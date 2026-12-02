import {
  getStreamingAvailabilityCache,
  parseJsonSafe,
  tryConsumeStreamingApiQuota,
  upsertStreamingAvailabilityCache,
} from "./store";
import {
  extractDeStreamingProviders,
  normalizeProviderKey,
  type DeStreamingProvider,
  type MediaDetails,
  type WatchProviderItem,
} from "./tmdb";

const RAPIDAPI_HOST = "streaming-availability.p.rapidapi.com";
const DIRECT_API_HOST = "api.movieofthenight.com";
const ALLOWED_API_HOSTS = new Set([RAPIDAPI_HOST, DIRECT_API_HOST]);
const DEFAULT_RAPIDAPI_BASE_URL = `https://${RAPIDAPI_HOST}`;
const DEFAULT_DIRECT_BASE_URL = `https://${DIRECT_API_HOST}/v4`;
const DEFAULT_CACHE_TTL_DAYS = 14;
const NOT_FOUND_TTL_DAYS = 7;
const DEFAULT_MONTHLY_LIMIT = 950;
const MIN_EXPIRY_MS = 6 * 60 * 60 * 1000; // 6 hours floor
const FETCH_TIMEOUT_MS = 4500;
const MAX_POSTGRES_INT4 = 2_147_483_647;

export interface EnrichStreamingOptions {
  allowExternalFetch?: boolean;
}

interface CachedDeStreamingPayload {
  flatrate: WatchProviderItem[];
  free: WatchProviderItem[];
  notFound?: boolean;
}

interface VerifiedDeStreamingResult {
  payload: CachedDeStreamingPayload;
  fetchedAt: string;
}

interface ServiceMeta {
  providerId: number;
  providerName: string;
  logoPath: string;
}

// Official TMDB DE square icon paths mapped by Streaming Availability API service IDs
const DE_SERVICE_META: Record<string, ServiceMeta> = {
  netflix: { providerId: 8, providerName: "Netflix", logoPath: "/rK1KljqmbvO9HQa1PBFLILWah72.png" },
  prime: { providerId: 9, providerName: "Amazon Prime Video", logoPath: "/gMZdpavHmxFNnLpMHwVxfqeux2g.png" },
  disney: { providerId: 337, providerName: "Disney Plus", logoPath: "/5eZ872CghnHFLB1j8grszbrx0dx.png" },
  apple: { providerId: 350, providerName: "Apple TV+", logoPath: "/v9SnyvYt0U3KGgBH3Sbh3z4yODe.png" },
  wow: { providerId: 30, providerName: "WOW", logoPath: "/2o26YwA7tXQ7I6CSrMvO9Rj4oNi.png" },
  paramount: { providerId: 531, providerName: "Paramount+", logoPath: "/pkx3klJlwW5JdtaulvDx6hDNtch.png" },
  crunchyroll: { providerId: 283, providerName: "Crunchyroll", logoPath: "/uFL3c4Cq8M6WoLymlC5Y8bmGytV.png" },
  hbo: { providerId: 1899, providerName: "Max", logoPath: "" },
  max: { providerId: 1899, providerName: "Max", logoPath: "" },
  mubi: { providerId: 11, providerName: "MUBI", logoPath: "/k7iSlvgWzZuO4zU5PcBjhABMuia.png" },
  joyn: { providerId: 304, providerName: "Joyn", logoPath: "/fXtgvU410LTT6NjQ4ERdUzoUHQC.png" },
  rtl: { providerId: 2750, providerName: "RTL+", logoPath: "/er0P3HwuVruKgnOqF8CoNdAAPPD.png" },
  magentatv: { providerId: 2412, providerName: "MagentaTV+", logoPath: "/2HcyGXRwSTh3DkgDwaF59AzACHu.png" },
  ard: { providerId: 219, providerName: "ARD Mediathek", logoPath: "/t3BatjPEMio5Y6uNZ2OpUifOrEK.png" },
  zdf: { providerId: 537, providerName: "ZDF", logoPath: "/sQsgEUFPgsuJaBf68OJ7s6ht6ta.png" },
  arte: { providerId: 234, providerName: "Arte", logoPath: "/ieo2l4zOaljYqJNGxWY8jWryld5.png" },
};

const inFlightRequests = new Map<string, Promise<VerifiedDeStreamingResult | null>>();

function isValidTmdbId(tmdbId: number): boolean {
  return Number.isInteger(tmdbId) && tmdbId > 0 && tmdbId <= MAX_POSTGRES_INT4;
}

function getApiConfig(): { apiKey: string; baseUrl: string; isRapidApi: boolean } | null {
  const apiKey = (
    process.env.STREAMING_AVAILABILITY_API_KEY ||
    process.env.RAPIDAPI_KEY ||
    ""
  ).trim();
  if (!apiKey) return null;

  const isDirectKey = apiKey.startsWith("motn-");
  const fallbackBase = isDirectKey ? DEFAULT_DIRECT_BASE_URL : DEFAULT_RAPIDAPI_BASE_URL;
  const rawBase = (process.env.STREAMING_AVAILABILITY_BASE_URL || fallbackBase).trim();
  try {
    const parsed = new URL(rawBase);
    if (parsed.protocol !== "https:" || !ALLOWED_API_HOSTS.has(parsed.hostname)) {
      return { apiKey, baseUrl: fallbackBase, isRapidApi: !isDirectKey };
    }
    const cleanBase = `${parsed.origin}${parsed.pathname.replace(/\/+$/, "")}`;
    return {
      apiKey,
      baseUrl: cleanBase,
      isRapidApi: parsed.hostname === RAPIDAPI_HOST,
    };
  } catch {
    return { apiKey, baseUrl: fallbackBase, isRapidApi: !isDirectKey };
  }
}

function parseBoundedIntEnv(raw: string | undefined, fallback: number, max: number): number {
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 1) return fallback;
  return Math.min(max, Math.floor(parsed));
}

function getCacheTtlDays(): number {
  return parseBoundedIntEnv(process.env.STREAMING_CACHE_TTL_DAYS, DEFAULT_CACHE_TTL_DAYS, 31);
}

function getMonthlyLimit(): number {
  return parseBoundedIntEnv(
    process.env.STREAMING_AVAILABILITY_MONTHLY_LIMIT,
    DEFAULT_MONTHLY_LIMIT,
    100_000
  );
}

function getCurrentMonthKey(now = new Date()): string {
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
}

function getNextMonthBoundary(now = new Date()): Date {
  // 1st of next UTC month at 03:00 UTC (aligned with monthly catalog rotations)
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1, 3, 0, 0));
}

/**
 * Computes smart DB cache expiration:
 * 1. At most until the 1st of next month (03:00 UTC) when major streaming rotations occur.
 * 2. Capped at `STREAMING_CACHE_TTL_DAYS` (default 14 days) so mid-month additions surface timely.
 * 3. Shortened to `expiresOn + 1h` if any DE offer reports an earlier removal timestamp.
 */
function computeSmartCacheExpiry(payload: CachedDeStreamingPayload, now = new Date()): Date {
  const nowMs = now.getTime();
  const nextMonthMs = getNextMonthBoundary(now).getTime();

  if (payload.notFound) {
    const notFoundCapMs = nowMs + NOT_FOUND_TTL_DAYS * 24 * 60 * 60 * 1000;
    return new Date(Math.min(nextMonthMs, notFoundCapMs));
  }

  const ttlCapMs = nowMs + getCacheTtlDays() * 24 * 60 * 60 * 1000;
  let targetMs = Math.min(nextMonthMs, ttlCapMs);

  const allOffers = [...payload.flatrate, ...payload.free];
  for (const offer of allOffers) {
    if (typeof offer.expiresOn === "number" && Number.isFinite(offer.expiresOn) && offer.expiresOn > 0) {
      const expireCheckMs = offer.expiresOn * 1000 + 60 * 60 * 1000; // 1h after removal
      if (expireCheckMs > nowMs && expireCheckMs < targetMs) {
        targetMs = expireCheckMs;
      }
    }
  }

  return new Date(Math.max(nowMs + MIN_EXPIRY_MS, targetMs));
}

function sanitizeHttpsUrl(raw: unknown): string | undefined {
  if (typeof raw !== "string" || !raw.trim()) return undefined;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== "https:") return undefined;
    return parsed.toString();
  } catch {
    return undefined;
  }
}

function hashServiceId(serviceId: string): number {
  let hash = 0;
  for (let i = 0; i < serviceId.length; i++) {
    hash = (hash * 31 + serviceId.charCodeAt(i)) | 0;
  }
  return -Math.max(1, Math.abs(hash) % 1_000_000);
}

function parseApiStreamingOptions(rawOptions: unknown): CachedDeStreamingPayload {
  if (!Array.isArray(rawOptions)) {
    return { flatrate: [], free: [] };
  }

  const flatrateMap = new Map<string, WatchProviderItem>();
  const freeMap = new Map<string, WatchProviderItem>();

  for (const option of rawOptions) {
    if (!option || typeof option !== "object") continue;
    const rec = option as Record<string, unknown>;
    const optionType = typeof rec.type === "string" ? rec.type.toLowerCase() : "";

    // Only map true base subscriptions (`subscription`) and free streams (`free`);
    // explicitly exclude `addon` (Amazon/Apple Channels), `rent`, and `buy`.
    if (optionType !== "subscription" && optionType !== "free") continue;

    const serviceObj = rec.service as Record<string, unknown> | undefined;
    const rawServiceId = typeof serviceObj?.id === "string" ? serviceObj.id.toLowerCase().trim() : "";
    const rawServiceName = typeof serviceObj?.name === "string" ? serviceObj.name.trim() : "";
    if (!rawServiceId && !rawServiceName) continue;

    const meta = DE_SERVICE_META[rawServiceId];
    const providerName = meta?.providerName || rawServiceName || rawServiceId;
    const { key } = normalizeProviderKey(providerName);
    const providerId = meta?.providerId ?? hashServiceId(rawServiceId || key);
    const logoPath = meta?.logoPath ?? "";

    const deepLink = sanitizeHttpsUrl(rec.link);
    const rawExpiresOn = typeof rec.expiresOn === "number" && Number.isFinite(rec.expiresOn) ? rec.expiresOn : undefined;
    const expiresSoon = rec.expiresSoon === true;

    const targetMap = optionType === "subscription" ? flatrateMap : freeMap;
    const existing = targetMap.get(key);
    if (!existing) {
      targetMap.set(key, {
        provider_id: providerId,
        provider_name: providerName,
        logo_path: logoPath,
        ...(deepLink ? { deepLink } : {}),
        ...(rawExpiresOn ? { expiresOn: rawExpiresOn } : {}),
        ...(expiresSoon ? { expiresSoon: true } : {}),
      });
    } else {
      if (!existing.deepLink && deepLink) existing.deepLink = deepLink;
      if (rawExpiresOn && (!existing.expiresOn || rawExpiresOn < existing.expiresOn)) {
        existing.expiresOn = rawExpiresOn;
      }
      if (expiresSoon) existing.expiresSoon = true;
    }
  }

  return {
    flatrate: Array.from(flatrateMap.values()),
    free: Array.from(freeMap.values()),
  };
}

async function readFreshCache(
  tmdbId: number,
  mediaType: "movie" | "tv"
): Promise<VerifiedDeStreamingResult | null> {
  if (!isValidTmdbId(tmdbId)) return null;
  try {
    const cached = await getStreamingAvailabilityCache(tmdbId, mediaType, "DE");
    if (!cached) return null;
    if (new Date(cached.expiresAt).getTime() <= Date.now()) return null;
    const rawPayload = parseJsonSafe<Partial<CachedDeStreamingPayload> | null>(
      cached.payloadJson,
      null
    );
    if (!rawPayload || typeof rawPayload !== "object") return null;
    const payload: CachedDeStreamingPayload = {
      flatrate: Array.isArray(rawPayload.flatrate) ? rawPayload.flatrate : [],
      free: Array.isArray(rawPayload.free) ? rawPayload.free : [],
      notFound: rawPayload.notFound === true,
    };
    return { payload, fetchedAt: cached.fetchedAt };
  } catch {
    return null;
  }
}

async function fetchAndCacheVerifiedDeStreaming(
  tmdbId: number,
  mediaType: "movie" | "tv"
): Promise<VerifiedDeStreamingResult | null> {
  if (!isValidTmdbId(tmdbId)) return null;
  const fresh = await readFreshCache(tmdbId, mediaType);
  if (fresh) return fresh;

  const config = getApiConfig();
  if (!config) return null;

  try {
    const monthKey = getCurrentMonthKey();
    const monthlyLimit = getMonthlyLimit();
    const quota = await tryConsumeStreamingApiQuota(monthKey, monthlyLimit);
    if (!quota.allowed) {
      console.warn(
        `[StreamingAvailability] Monthly quota limit (${monthlyLimit}) reached for ${monthKey}; falling back to TMDB.`
      );
      return null;
    }

    const url = `${config.baseUrl}/shows/${mediaType}/${tmdbId}?country=de&series_granularity=show`;
    const headers: Record<string, string> = config.isRapidApi
      ? {
          "X-RapidAPI-Key": config.apiKey,
          "X-RapidAPI-Host": RAPIDAPI_HOST,
        }
      : {
          "X-API-Key": config.apiKey,
        };

    const res = await fetch(url, {
      headers,
      cache: "no-store",
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });

    if (res.status === 404) {
      const notFoundPayload: CachedDeStreamingPayload = {
        flatrate: [],
        free: [],
        notFound: true,
      };
      const expiresAt = computeSmartCacheExpiry(notFoundPayload);
      await upsertStreamingAvailabilityCache({
        tmdbId,
        mediaType,
        country: "DE",
        payloadJson: JSON.stringify(notFoundPayload),
        expiresAt,
      });
      return { payload: notFoundPayload, fetchedAt: new Date().toISOString() };
    }

    if (!res.ok) {
      console.warn(
        `[StreamingAvailability] HTTP ${res.status} for ${mediaType}/${tmdbId}; falling back to TMDB.`
      );
      return null;
    }

    const data = await res.json();
    const payload = parseApiStreamingOptions(data?.streamingOptions?.de);
    const expiresAt = computeSmartCacheExpiry(payload);

    await upsertStreamingAvailabilityCache({
      tmdbId,
      mediaType,
      country: "DE",
      payloadJson: JSON.stringify(payload),
      expiresAt,
    });

    return { payload, fetchedAt: new Date().toISOString() };
  } catch (err) {
    console.warn(`[StreamingAvailability] Fetch failed for ${mediaType}/${tmdbId}:`, err);
    return null;
  }
}

async function getVerifiedDeStreaming(
  tmdbId: number,
  mediaType: "movie" | "tv",
  allowExternalFetch: boolean
): Promise<VerifiedDeStreamingResult | null> {
  if (!isValidTmdbId(tmdbId)) return null;
  if (!allowExternalFetch) {
    return readFreshCache(tmdbId, mediaType);
  }

  const key = `${mediaType}:${tmdbId}`;
  const existingPromise = inFlightRequests.get(key);
  if (existingPromise) return existingPromise;

  const promise = fetchAndCacheVerifiedDeStreaming(tmdbId, mediaType).finally(() => {
    inFlightRequests.delete(key);
  });
  inFlightRequests.set(key, promise);
  return promise;
}

function hydrateMissingLogosFromTmdb(
  providers: WatchProviderItem[],
  tmdbProviders: WatchProviderItem[]
): WatchProviderItem[] {
  if (providers.length === 0 || tmdbProviders.length === 0) return providers;
  const tmdbLogoByKey = new Map<string, string>();
  for (const tp of tmdbProviders) {
    if (tp.logo_path) {
      const { key } = normalizeProviderKey(tp.provider_name);
      if (!tmdbLogoByKey.has(key)) {
        tmdbLogoByKey.set(key, tp.logo_path);
      }
    }
  }
  return providers.map((p) => {
    if (p.logo_path) return p;
    const { key } = normalizeProviderKey(p.provider_name);
    const fallbackLogo = tmdbLogoByKey.get(key);
    return fallbackLogo ? { ...p, logo_path: fallbackLogo } : p;
  });
}

/**
 * Enriches TMDB `MediaDetails` with DB-cached, verified German (`DE`) streaming availability
 * from Streaming Availability API (Movie of the Night). Falls back seamlessly to TMDB on
 * upcoming titles, missing API key, quota exhaustion, 404, or network errors.
 */
export async function enrichDetailsWithVerifiedDeStreaming(
  details: MediaDetails,
  options: EnrichStreamingOptions = {}
): Promise<MediaDetails> {
  // Never waste API quota on unreleased/upcoming titles
  const verified = details.isUpcoming
    ? null
    : await getVerifiedDeStreaming(
        details.id,
        details.mediaType,
        Boolean(options.allowExternalFetch)
      );
  if (!verified || verified.payload.notFound) {
    return {
      ...details,
      watchProvidersDE: {
        ...details.watchProvidersDE,
        source: "tmdb",
      },
    };
  }

  const tmdbAll = [
    ...details.watchProvidersDE.flatrate,
    ...details.watchProvidersDE.free,
  ];
  const verifiedFlatrate = hydrateMissingLogosFromTmdb(verified.payload.flatrate, tmdbAll);
  const verifiedFree = hydrateMissingLogosFromTmdb(verified.payload.free, tmdbAll);

  // Preserve German public-broadcaster Mediatheken (ARD / ZDF / Arte) from TMDB if not already listed
  const flatrateKeys = new Set(
    verifiedFlatrate.map((p) => normalizeProviderKey(p.provider_name).key)
  );
  const freeKeys = new Set(verifiedFree.map((p) => normalizeProviderKey(p.provider_name).key));
  const preservedPublicMediatheken = details.watchProvidersDE.free.filter((p) => {
    const { key } = normalizeProviderKey(p.provider_name);
    return key === "ard_zdf" && !freeKeys.has(key);
  });

  const finalFree = [...verifiedFree, ...preservedPublicMediatheken];
  const verifiedDeKeys = new Set<string>([...flatrateKeys, ...freeKeys]);
  if (preservedPublicMediatheken.length > 0) verifiedDeKeys.add("ard_zdf");

  // Keep VPN tab consistent with verified DE availability (removes stale "DE" flags e.g. expired Disney+)
  const reconciledVpnProviders = details.vpnProviders
    .map((vp) => {
      const hasDe = vp.countries.some((c) => c.code === "DE");
      const shouldHaveDe = verifiedDeKeys.has(vp.normalizedKey);
      if (hasDe && !shouldHaveDe) {
        return {
          ...vp,
          countries: vp.countries.filter((c) => c.code !== "DE"),
        };
      }
      if (!hasDe && shouldHaveDe) {
        const streamType: "flatrate" | "free" = flatrateKeys.has(vp.normalizedKey)
          ? "flatrate"
          : "free";
        return {
          ...vp,
          countries: [
            {
              code: "DE",
              name: "Deutschland",
              flag: "🇩🇪",
              type: streamType,
              link: details.watchProvidersDE.link,
            },
            ...vp.countries,
          ],
        };
      }
      return vp;
    })
    .filter((vp) => vp.countries.length > 0);

  return {
    ...details,
    watchProvidersDE: {
      ...details.watchProvidersDE,
      source: "streaming_availability",
      verifiedAt: verified.fetchedAt,
      flatrate: verifiedFlatrate,
      free: finalFree,
    },
    vpnProviders: reconciledVpnProviders,
  };
}

/**
 * Read-only cache lookup for background jobs (e.g. Watchlist Alerts).
 * Uses already-cached verified DE availability without spending any external API quota.
 */
export async function getCachedVerifiedDeStreamingProviders(
  tmdbId: number,
  mediaType: "movie" | "tv"
): Promise<DeStreamingProvider[] | null> {
  const fresh = await readFreshCache(tmdbId, mediaType);
  if (!fresh || fresh.payload.notFound) return null;
  return extractDeStreamingProviders(fresh.payload);
}
