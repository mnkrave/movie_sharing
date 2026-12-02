import { OSCAR_WINNERS, getOscarInfo, OscarWinnerMeta } from "./oscars";

const TMDB_API_KEY = process.env.TMDB_API_KEY || "";
const TMDB_BASE_URL = "https://api.themoviedb.org/3";

export interface MediaItem {
  id: number;
  mediaType: "movie" | "tv";
  title: string;
  originalTitle?: string;
  overview: string;
  posterPath: string | null;
  backdropPath: string | null;
  releaseYear: string;
  releaseDate?: string;
  isUpcoming?: boolean;
  status?: string;
  voteAverage: number;
  voteCount?: number;
  rank?: number;
  genreIds?: number[];
  oscarInfo?: OscarWinnerMeta;
  popularity?: number;
}

export interface WatchProviderItem {
  provider_id: number;
  provider_name: string;
  logo_path: string;
  deepLink?: string;
  expiresOn?: number; // Unix timestamp in seconds when offer leaves the service
  expiresSoon?: boolean;
}

export interface CountryWatchData {
  countryCode: string;
  countryName: string;
  flag: string;
  link?: string;
  source?: "streaming_availability" | "tmdb";
  verifiedAt?: string;
  flatrate: WatchProviderItem[];
  free: WatchProviderItem[];
  rent: WatchProviderItem[];
  buy: WatchProviderItem[];
}

export interface GlobalProviderVpnMatch {
  providerName: string;
  normalizedKey: string;
  logoPath: string;
  countries: {
    code: string;
    name: string;
    flag: string;
    type: "flatrate" | "free";
    link?: string;
  }[];
}

export interface MediaCollectionPart {
  id: number;
  mediaType: "movie";
  title: string;
  posterPath: string | null;
  backdropPath: string | null;
  releaseYear: string;
  releaseDate?: string;
  isUpcoming?: boolean;
  voteAverage: number;
  overview?: string;
}

export function formatGermanReleaseDate(dateStr?: string | null): string {
  if (!dateStr) return "";
  try {
    const parts = dateStr.trim().split("-");
    if (parts.length === 3) {
      const year = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10) - 1;
      const day = parseInt(parts[2], 10);
      const d = new Date(year, month, day);
      if (!isNaN(d.getTime())) {
        return d.toLocaleDateString("de-DE", {
          day: "numeric",
          month: "long",
          year: "numeric",
        });
      }
    } else if (parts.length === 1 && parts[0].length === 4) {
      return parts[0];
    }
  } catch {}
  return dateStr;
}

export interface MediaCollectionInfo {
  id: number;
  name: string;
  overview?: string;
  posterPath: string | null;
  backdropPath: string | null;
  parts: MediaCollectionPart[];
}

export interface MediaDetails extends MediaItem {
  runtime?: number;
  numberOfSeasons?: number;
  numberOfEpisodes?: number;
  seasons?: {
    id: number;
    name: string;
    seasonNumber: number;
    episodeCount?: number;
    posterPath?: string | null;
  }[];
  genres: { id: number; name: string }[];
  tagline?: string;
  imdbId?: string;
  director?: string;
  cast: {
    id: number;
    name: string;
    character: string;
    profilePath: string | null;
  }[];
  trailerKey?: string;
  watchProvidersDE: CountryWatchData;
  vpnProviders: GlobalProviderVpnMatch[];
  allCountriesFlatrate: CountryWatchData[];
  similar: MediaItem[];
  collection?: MediaCollectionInfo | null;
}

export const COUNTRY_META: Record<string, { name: string; flag: string; priority: number }> = {
  DE: { name: "Deutschland", flag: "🇩🇪", priority: 1 },
  AT: { name: "Österreich", flag: "🇦🇹", priority: 2 },
  CH: { name: "Schweiz", flag: "🇨🇭", priority: 3 },
  US: { name: "USA", flag: "🇺🇸", priority: 4 },
  GB: { name: "Großbritannien (UK)", flag: "🇬🇧", priority: 5 },
  JP: { name: "Japan", flag: "🇯🇵", priority: 6 },
  CA: { name: "Kanada", flag: "🇨🇦", priority: 7 },
  AU: { name: "Australien", flag: "🇦🇺", priority: 8 },
  NL: { name: "Niederlande", flag: "🇳🇱", priority: 9 },
  FR: { name: "Frankreich", flag: "🇫🇷", priority: 10 },
  ES: { name: "Spanien", flag: "🇪🇸", priority: 11 },
  IT: { name: "Italien", flag: "🇮🇹", priority: 12 },
  KR: { name: "Südkorea", flag: "🇰🇷", priority: 13 },
  SE: { name: "Schweden", flag: "🇸🇪", priority: 14 },
  NO: { name: "Norwegen", flag: "🇳🇴", priority: 15 },
  DK: { name: "Dänemark", flag: "🇩🇰", priority: 16 },
  BR: { name: "Brasilien", flag: "🇧🇷", priority: 17 },
  MX: { name: "Mexiko", flag: "🇲🇽", priority: 18 },
  IN: { name: "Indien", flag: "🇮🇳", priority: 19 },
  SG: { name: "Singapur", flag: "🇸🇬", priority: 20 },
  HK: { name: "Hongkong", flag: "🇭🇰", priority: 21 },
  TW: { name: "Taiwan", flag: "🇹🇼", priority: 22 },
  PL: { name: "Polen", flag: "🇵🇱", priority: 23 },
  TR: { name: "Türkei", flag: "🇹🇷", priority: 24 },
  AR: { name: "Argentinien", flag: "🇦🇷", priority: 25 },
  IE: { name: "Irland", flag: "🇮🇪", priority: 26 },
  BE: { name: "Belgien", flag: "🇧🇪", priority: 27 },
  PT: { name: "Portugal", flag: "🇵🇹", priority: 28 },
  FI: { name: "Finnland", flag: "🇫🇮", priority: 29 },
  NZ: { name: "Neuseeland", flag: "🇳🇿", priority: 30 },
  ZA: { name: "Südafrika", flag: "🇿🇦", priority: 31 },
  TH: { name: "Thailand", flag: "🇹🇭", priority: 32 },
  PH: { name: "Philippinen", flag: "🇵🇭", priority: 33 },
  ID: { name: "Indonesien", flag: "🇮🇩", priority: 34 },
  MY: { name: "Malaysia", flag: "🇲🇾", priority: 35 },
  CZ: { name: "Tschechien", flag: "🇨🇿", priority: 36 },
  HU: { name: "Ungarn", flag: "🇭🇺", priority: 37 },
  RO: { name: "Rumänien", flag: "🇷🇴", priority: 38 },
  GR: { name: "Griechenland", flag: "🇬🇷", priority: 39 },
  IL: { name: "Israel", flag: "🇮🇱", priority: 40 },
};

export const POPULAR_SUBSCRIPTIONS = [
  { key: "netflix", label: "Netflix", color: "#E50914" },
  { key: "prime", label: "Amazon Prime Video", color: "#00A8E1" },
  { key: "disney", label: "Disney+", color: "#113CCF" },
  { key: "apple", label: "Apple TV+", color: "#A2AAAD" },
  { key: "wow", label: "WOW / Sky", color: "#00D787" },
  { key: "paramount", label: "Paramount+", color: "#0064FF" },
  { key: "crunchyroll", label: "Crunchyroll", color: "#F47521" },
  { key: "max", label: "Max (HBO)", color: "#7B2CBF" },
  { key: "mubi", label: "MUBI", color: "#001489" },
  { key: "ard_zdf", label: "ARD / ZDF / Arte", color: "#F59E0B" },
  { key: "joyn", label: "Joyn", color: "#00E0FF" },
  { key: "rtl", label: "RTL+", color: "#E50000" },
];

export interface GenreMeta {
  id: number;
  name: string;
  emoji: string;
  label: string;
}

// 19 offizielle TMDB Movie Genres (Deutsche Bezeichnungen)
export const OFFICIAL_MOVIE_GENRES: GenreMeta[] = [
  { id: 28, name: "Action", emoji: "💥", label: "💥 Action" },
  { id: 12, name: "Abenteuer", emoji: "🗺️", label: "🗺️ Abenteuer" },
  { id: 16, name: "Animation", emoji: "✨", label: "✨ Animation" },
  { id: 35, name: "Komödie", emoji: "😂", label: "😂 Komödie" },
  { id: 80, name: "Krimi", emoji: "🕵️", label: "🕵️ Krimi" },
  { id: 99, name: "Dokumentarfilm", emoji: "🎥", label: "🎥 Dokumentarfilm" },
  { id: 18, name: "Drama", emoji: "🎭", label: "🎭 Drama" },
  { id: 10751, name: "Familie", emoji: "👨‍👩‍👧‍👦", label: "👨‍👩‍👧‍👦 Familie" },
  { id: 14, name: "Fantasy", emoji: "🧙‍♂️", label: "🧙‍♂️ Fantasy" },
  { id: 36, name: "Historie", emoji: "📜", label: "📜 Historie" },
  { id: 27, name: "Horror", emoji: "🩸", label: "🩸 Horror" },
  { id: 10402, name: "Musik", emoji: "🎵", label: "🎵 Musik" },
  { id: 9648, name: "Mystery", emoji: "🔍", label: "🔍 Mystery" },
  { id: 10749, name: "Liebesfilm", emoji: "❤️", label: "❤️ Liebesfilm" },
  { id: 878, name: "Science Fiction", emoji: "🚀", label: "🚀 Science Fiction" },
  { id: 10770, name: "TV-Film", emoji: "📺", label: "📺 TV-Film" },
  { id: 53, name: "Thriller", emoji: "😱", label: "😱 Thriller" },
  { id: 10752, name: "Kriegsfilm", emoji: "🪖", label: "🪖 Kriegsfilm" },
  { id: 37, name: "Western", emoji: "🤠", label: "🤠 Western" },
];

// 16 offizielle TMDB TV / Serien Genres
export const OFFICIAL_TV_GENRES: GenreMeta[] = [
  { id: 10759, name: "Action & Adventure", emoji: "💥", label: "💥 Action & Adventure" },
  { id: 16, name: "Animation", emoji: "✨", label: "✨ Animation" },
  { id: 35, name: "Comedy", emoji: "😂", label: "😂 Comedy" },
  { id: 80, name: "Crime", emoji: "🕵️", label: "🕵️ Crime" },
  { id: 99, name: "Documentary", emoji: "🎥", label: "🎥 Documentary" },
  { id: 18, name: "Drama", emoji: "🎭", label: "🎭 Drama" },
  { id: 10751, name: "Family", emoji: "👨‍👩‍👧‍👦", label: "👨‍👩‍👧‍👦 Family" },
  { id: 10762, name: "Kids", emoji: "🎈", label: "🎈 Kids" },
  { id: 9648, name: "Mystery", emoji: "🔍", label: "🔍 Mystery" },
  { id: 10763, name: "News", emoji: "📰", label: "📰 News" },
  { id: 10764, name: "Reality", emoji: "🌟", label: "🌟 Reality" },
  { id: 10765, name: "Sci-Fi & Fantasy", emoji: "🚀", label: "🚀 Sci-Fi & Fantasy" },
  { id: 10766, name: "Soap", emoji: "💔", label: "💔 Soap" },
  { id: 10767, name: "Talk", emoji: "🎙️", label: "🎙️ Talk" },
  { id: 10768, name: "War & Politics", emoji: "🪖", label: "🪖 War & Politics" },
  { id: 37, name: "Western", emoji: "🤠", label: "🤠 Western" },
];

export const ALL_GENRES_MAP: Record<number, GenreMeta> = {
  ...Object.fromEntries(OFFICIAL_TV_GENRES.map((g) => [g.id, g])),
  ...Object.fromEntries(OFFICIAL_MOVIE_GENRES.map((g) => [g.id, g])),
};

const MOVIE_GENRE_ID_SET = new Set(OFFICIAL_MOVIE_GENRES.map((g) => g.id));
const TV_GENRE_ID_SET = new Set(OFFICIAL_TV_GENRES.map((g) => g.id));

const MOVIE_TO_TV_GENRE_MAP: Record<number, number[]> = {
  28: [10759], // Action -> Action & Adventure
  12: [10759], // Abenteuer -> Action & Adventure
  878: [10765], // Science Fiction -> Sci-Fi & Fantasy
  14: [10765], // Fantasy -> Sci-Fi & Fantasy
  10752: [10768], // Kriegsfilm -> War & Politics
  53: [80, 9648], // Thriller -> Crime / Mystery
  10749: [18], // Liebesfilm -> Drama
  36: [18, 99], // Historie -> Drama / Documentary
};

const TV_TO_MOVIE_GENRE_MAP: Record<number, number[]> = {
  10759: [28, 12], // Action & Adventure -> Action, Abenteuer
  10765: [878, 14], // Sci-Fi & Fantasy -> Sci-Fi, Fantasy
  10768: [10752, 18], // War & Politics -> Kriegsfilm, Drama
  10762: [10751, 16], // Kids -> Familie, Animation
};

/**
 * Converts mixed movie/TV TMDB genre IDs into valid genre IDs for the target discover endpoint.
 */
export function mapGenreIdsForMediaType(
  genreIds: number[],
  targetType: "movie" | "tv"
): number[] {
  const validSet = targetType === "tv" ? TV_GENRE_ID_SET : MOVIE_GENRE_ID_SET;
  const fallbackMap = targetType === "tv" ? MOVIE_TO_TV_GENRE_MAP : TV_TO_MOVIE_GENRE_MAP;
  const result: number[] = [];
  const seen = new Set<number>();

  for (const id of genreIds) {
    if (validSet.has(id)) {
      if (!seen.has(id)) {
        seen.add(id);
        result.push(id);
      }
      continue;
    }
    const mapped = fallbackMap[id] || [];
    for (const mId of mapped) {
      if (validSet.has(mId) && !seen.has(mId)) {
        seen.add(mId);
        result.push(mId);
      }
    }
  }
  return result;
}

export function getGenreMeta(id: number, mediaType?: "movie" | "tv"): GenreMeta | undefined {
  if (mediaType === "tv") {
    const tv = OFFICIAL_TV_GENRES.find((g) => g.id === id);
    if (tv) return tv;
  }
  return ALL_GENRES_MAP[id];
}

export function resolveItemGenres(
  mediaType: "movie" | "tv",
  genreIds?: number[],
  genres?: { id: number; name: string }[]
): { id: number; name: string; emoji: string }[] {
  if (genres && genres.length > 0) {
    return genres.map((g) => {
      const meta = getGenreMeta(g.id, mediaType);
      return {
        id: g.id,
        name: g.name || meta?.name || "Genre",
        emoji: meta?.emoji || "🎬",
      };
    });
  }

  if (genreIds && genreIds.length > 0) {
    return genreIds
      .map((id) => {
        const meta = getGenreMeta(id, mediaType);
        if (!meta) return null;
        return {
          id: meta.id,
          name: meta.name,
          emoji: meta.emoji,
        };
      })
      .filter(Boolean) as { id: number; name: string; emoji: string }[];
  }

  return [];
}

export function normalizeProviderKey(name: string): { key: string; displayName: string } {
  const lower = name.toLowerCase();
  if (lower.includes("netflix")) return { key: "netflix", displayName: "Netflix" };
  if (lower.includes("amazon prime") || lower.includes("prime video"))
    return { key: "prime", displayName: "Amazon Prime Video" };
  if (lower.includes("disney")) return { key: "disney", displayName: "Disney+" };
  if (lower.includes("apple tv")) return { key: "apple", displayName: "Apple TV+" };
  if (lower.includes("wow") || lower.includes("sky go") || lower.includes("now tv"))
    return { key: "wow", displayName: "WOW / Sky" };
  if (lower.includes("paramount")) return { key: "paramount", displayName: "Paramount+" };
  if (lower.includes("crunchyroll")) return { key: "crunchyroll", displayName: "Crunchyroll" };
  if (lower === "max" || lower.includes("hbo max")) return { key: "max", displayName: "Max (HBO)" };
  if (lower.includes("mubi")) return { key: "mubi", displayName: "MUBI" };
  if (lower.includes("ard") || lower.includes("zdf") || lower.includes("arte"))
    return { key: "ard_zdf", displayName: name };
  if (lower.includes("hulu")) return { key: "hulu", displayName: "Hulu" };
  if (lower.includes("peacock")) return { key: "peacock", displayName: "Peacock" };
  if (lower.includes("bbc iplayer")) return { key: "bbc", displayName: "BBC iPlayer" };
  if (lower.includes("joyn")) return { key: "joyn", displayName: "Joyn" };
  if (lower.includes("rtl")) return { key: "rtl", displayName: "RTL+" };
  return { key: lower.replace(/[^a-z0-9]/g, "_"), displayName: name };
}

function getCountryInfo(code: string): { name: string; flag: string; priority: number } {
  if (COUNTRY_META[code]) return COUNTRY_META[code];
  // Generate regional indicator flag emoji from 2-letter ISO code
  const flag =
    code.length === 2
      ? String.fromCodePoint(
          ...code
            .toUpperCase()
            .split("")
            .map((c) => 127397 + c.charCodeAt(0))
        )
      : "🌍";
  return { name: code, flag, priority: 99 };
}

async function tmdbFetch<T>(endpoint: string, params: Record<string, string> = {}): Promise<T> {
  const url = new URL(`${TMDB_BASE_URL}${endpoint}`);
  url.searchParams.set("api_key", TMDB_API_KEY);
  if (!params.language) {
    url.searchParams.set("language", "de-DE");
  }
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, v);
  }

  const res = await fetch(url.toString(), {
    next: { revalidate: 3600 },
  });

  if (!res.ok) {
    throw new Error(`TMDB error ${res.status}: ${res.statusText}`);
  }
  return res.json();
}

function mapRawItem(raw: any, forceMediaType?: "movie" | "tv", rank?: number): MediaItem {
  const mediaType: "movie" | "tv" =
    forceMediaType || (raw.media_type === "tv" || raw.first_air_date ? "tv" : "movie");
  const title = raw.title || raw.name || "Unbekannter Titel";
  const originalTitle = raw.original_title || raw.original_name;
  const dateStr = (raw.release_date || raw.first_air_date || "").trim();
  const releaseYear = dateStr ? dateStr.slice(0, 4) : "";
  const oscarInfo = mediaType === "movie" ? getOscarInfo(raw.id) : undefined;

  const rawStatus = (raw.status || "").toLowerCase();
  const today = new Date().toISOString().slice(0, 10);
  const isStatusUpcoming = ["post production", "in production", "planned", "rumored", "pilot"].includes(rawStatus);
  const isFutureDate = Boolean(dateStr && dateStr > today);
  const isNoDateUpcoming = !dateStr && (raw.vote_count === 0 || raw.vote_count === undefined) && rawStatus !== "released" && rawStatus !== "ended" && rawStatus !== "canceled";
  const isUpcoming = Boolean(isStatusUpcoming || isFutureDate || (raw.is_upcoming ?? false) || isNoDateUpcoming);

  return {
    id: raw.id,
    mediaType,
    title,
    originalTitle,
    overview: raw.overview || "",
    posterPath: raw.poster_path || null,
    backdropPath: raw.backdrop_path || null,
    releaseYear,
    releaseDate: dateStr || undefined,
    isUpcoming,
    status: raw.status || undefined,
    voteAverage: typeof raw.vote_average === "number" ? Number(raw.vote_average.toFixed(1)) : 0,
    voteCount: raw.vote_count || 0,
    rank,
    genreIds: raw.genre_ids || (raw.genres ? raw.genres.map((g: any) => g.id) : []),
    oscarInfo,
    popularity: typeof raw.popularity === "number" ? raw.popularity : undefined,
  };
}

export async function getTopRatedMovies(pages = 3): Promise<MediaItem[]> {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const pagePromises = Array.from({ length: pages }, (_, i) =>
      tmdbFetch<{ results: any[] }>("/discover/movie", {
        sort_by: "vote_average.desc",
        "vote_count.gte": "4000",
        "primary_release_date.lte": today,
        page: String(i + 1),
      })
    );
    const responses = await Promise.all(pagePromises);
    const allResults = responses.flatMap((r) => r.results || []);
    return allResults.map((item, idx) => mapRawItem(item, "movie", idx + 1));
  } catch (err) {
    console.error("Fallback top rated movies due to error:", err);
    return getOscarWinnersList();
  }
}

export async function getTopRatedTv(pages = 2): Promise<MediaItem[]> {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const pagePromises = Array.from({ length: pages }, (_, i) =>
      tmdbFetch<{ results: any[] }>("/discover/tv", {
        sort_by: "vote_average.desc",
        "vote_count.gte": "2500",
        "first_air_date.lte": today,
        page: String(i + 1),
      })
    );
    const responses = await Promise.all(pagePromises);
    const allResults = responses.flatMap((r) => r.results || []);
    return allResults.map((item, idx) => mapRawItem(item, "tv", idx + 1));
  } catch (err) {
    console.error("Error fetching top rated TV:", err);
    return [];
  }
}

function dedupeAndMapTrendingItems(
  rawResults: any[] = [],
  mediaType: "all" | "movie" | "tv" = "all",
  options?: { requirePoster?: boolean; includeRank?: boolean }
): MediaItem[] {
  const seen = new Set<string>();
  const items: MediaItem[] = [];
  for (const raw of rawResults) {
    const resolvedType = mediaType === "all" ? raw.media_type : mediaType;
    if (resolvedType !== "movie" && resolvedType !== "tv") continue;
    const item = mapRawItem(
      raw,
      mediaType === "all" ? undefined : mediaType,
      options?.includeRank ? items.length + 1 : undefined
    );
    if (options?.requirePoster && !item.posterPath) continue;
    const key = `${item.mediaType}_${item.id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    items.push(item);
  }
  return items;
}

export async function getTrendingAll(pages = 2): Promise<MediaItem[]> {
  try {
    const pagePromises = Array.from({ length: pages }, (_, i) =>
      tmdbFetch<{ results: any[] }>("/trending/all/week", {
        page: String(i + 1),
      })
    );
    const responses = await Promise.all(pagePromises);
    const allResults = responses.flatMap((r) => r.results || []);
    return dedupeAndMapTrendingItems(allResults, "all", { includeRank: true });
  } catch (err) {
    console.error("Error fetching trending:", err);
    return getOscarWinnersList();
  }
}

export function getOscarWinnersList(): MediaItem[] {
  return OSCAR_WINNERS.map((o, idx) => ({
    id: o.tmdbId,
    mediaType: "movie",
    title: o.title,
    overview: o.overview,
    posterPath: o.posterPath,
    backdropPath: o.backdropPath,
    releaseYear: o.releaseYear,
    voteAverage: o.voteAverage,
    rank: idx + 1,
    oscarInfo: o,
  }));
}

/**
 * Fetches the most widely watched/voted movies & TV series of all time (`sort_by=vote_count.desc`)
 * for the Speed-Rating / Onboarding flow so users can quickly rate hundreds of well-known titles.
 */
export async function getMostWatchedOnboardingMedia(
  moviePages = 10,
  tvPages = 4
): Promise<MediaItem[]> {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const moviePromises = Array.from({ length: moviePages }, (_, i) =>
      tmdbFetch<{ results: any[] }>("/discover/movie", {
        sort_by: "vote_count.desc",
        "primary_release_date.lte": today,
        page: String(i + 1),
      })
    );
    const tvPromises = Array.from({ length: tvPages }, (_, i) =>
      tmdbFetch<{ results: any[] }>("/discover/tv", {
        sort_by: "vote_count.desc",
        "first_air_date.lte": today,
        page: String(i + 1),
      })
    );

    const [movieResponses, tvResponses] = await Promise.all([
      Promise.all(moviePromises),
      Promise.all(tvPromises),
    ]);

    const movies = movieResponses
      .flatMap((r) => r.results || [])
      .map((item) => mapRawItem(item, "movie"));
    const tvShows = tvResponses
      .flatMap((r) => r.results || [])
      .map((item) => mapRawItem(item, "tv"));

    // Interleave movies and series sorted by voteCount descending, deduplicating by mediaType+id
    const combined = [...movies, ...tvShows].sort(
      (a, b) => (b.voteCount || 0) - (a.voteCount || 0)
    );
    const seen = new Set<string>();
    return combined.filter((item) => {
      if (!item.posterPath) return false;
      const key = `${item.mediaType}_${item.id}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  } catch (err) {
    console.error("Error fetching onboarding media:", err);
    return getTopRatedMovies(5);
  }
}

function mapSearchMultiResults(rawResults: any[] = []): MediaItem[] {
  return rawResults
    .filter(
      (r) =>
        (r.media_type === "movie" || r.media_type === "tv") &&
        (r.poster_path || r.backdrop_path)
    )
    .map((item) => mapRawItem(item));
}

export async function searchMultiMedia(query: string, page = 1): Promise<MediaItem[]> {
  if (!query.trim()) return [];
  try {
    const data = await tmdbFetch<{ results: any[] }>("/search/multi", {
      query: query.trim(),
      include_adult: "false",
      page: String(page),
    });
    return mapSearchMultiResults(data.results).slice(0, 24);
  } catch (err) {
    console.error("Search error:", err);
    return [];
  }
}

export interface DiscoverFilters {
  mediaType?: "all" | "movie" | "tv";
  genreId?: number | null;
  director?: string | null;
  actor?: string | null;
  country?: string | null;
  minRating?: number | null;
  era?: string | null;
  sortBy?: "popularity.desc" | "vote_average.desc" | "primary_release_date.desc";
  query?: string | null;
  page?: number;
}

export interface DiscoverMediaResult {
  results: MediaItem[];
  page: number;
  totalPages: number;
  hasMore: boolean;
}

export async function getTrendingPage(
  mediaType: "all" | "movie" | "tv" = "all",
  page = 1
): Promise<DiscoverMediaResult> {
  const safePage = Math.min(500, Math.max(1, Math.floor(page || 1)));
  try {
    const res = await tmdbFetch<{ results: any[]; total_pages?: number }>(
      `/trending/${mediaType}/week`,
      { page: String(safePage) }
    );
    const results = dedupeAndMapTrendingItems(res.results || [], mediaType, {
      requirePoster: true,
    });
    const totalPages = Math.min(500, Math.max(1, res.total_pages || 1));
    return {
      results,
      page: safePage,
      totalPages,
      hasMore: safePage < totalPages && results.length > 0,
    };
  } catch (err) {
    console.error("Error fetching trending page:", err);
    return { results: [], page: safePage, totalPages: 1, hasMore: false };
  }
}

export async function discoverMedia(filters: DiscoverFilters): Promise<DiscoverMediaResult> {
  const mediaType = filters.mediaType || "all";
  const sortBy = filters.sortBy || "popularity.desc";
  const page = Math.min(500, Math.max(1, Math.floor(filters.page || 1)));

  // If title/keyword text query is provided, use search/multi and apply extra filters
  if (filters.query?.trim()) {
    try {
      const data = await tmdbFetch<{ results: any[]; total_pages?: number }>("/search/multi", {
        query: filters.query.trim(),
        include_adult: "false",
        page: String(page),
      });
      const rawSearchResults = mapSearchMultiResults(data.results);
      const filtered = rawSearchResults.filter((item) => {
        if (mediaType !== "all" && item.mediaType !== mediaType) return false;
        if (filters.genreId && item.genreIds) {
          const expectedIds = mapGenreIdsForMediaType([filters.genreId], item.mediaType);
          if (expectedIds.length === 0 || !item.genreIds.some((id) => expectedIds.includes(id))) {
            return false;
          }
        }
        if (filters.minRating && item.voteAverage < filters.minRating) return false;
        if (filters.era) {
          const year = parseInt(item.releaseYear, 10);
          if (!year) return false;
          if (filters.era === "new" && (year < 2024 || year > 2026)) return false;
          if (filters.era === "2020s" && (year < 2020 || year > 2029)) return false;
          if (filters.era === "2010s" && (year < 2010 || year > 2019)) return false;
          if (filters.era === "2000s" && (year < 2000 || year > 2009)) return false;
          if (filters.era === "1990s" && (year < 1990 || year > 1999)) return false;
          if (filters.era === "classics" && year > 1989) return false;
        }
        return true;
      });
      const totalPages = Math.min(500, Math.max(1, data.total_pages || 1));
      return {
        results: filtered,
        page,
        totalPages,
        hasMore: page < totalPages,
      };
    } catch (err) {
      console.error("Search discover error:", err);
      return { results: [], page, totalPages: 1, hasMore: false };
    }
  }

  // Resolve person IDs if director or actor provided
  let directorId: number | null = null;
  if (filters.director?.trim()) {
    try {
      const pData = await tmdbFetch<{ results: any[] }>("/search/person", {
        query: filters.director.trim(),
      });
      if (pData.results && pData.results.length > 0) {
        directorId = pData.results[0].id;
      }
    } catch {}
  }

  let actorId: number | null = null;
  if (filters.actor?.trim()) {
    try {
      const pData = await tmdbFetch<{ results: any[] }>("/search/person", {
        query: filters.actor.trim(),
      });
      if (pData.results && pData.results.length > 0) {
        actorId = pData.results[0].id;
      }
    } catch {}
  }

  const buildParams = (type: "movie" | "tv"): Record<string, string> => {
    const p: Record<string, string> = {
      page: String(page),
      sort_by:
        sortBy === "primary_release_date.desc" && type === "tv"
          ? "first_air_date.desc"
          : sortBy,
    };

    if (filters.genreId) {
      const mappedGenres = mapGenreIdsForMediaType([filters.genreId], type);
      p["with_genres"] =
        mappedGenres.length > 0 ? mappedGenres.join("|") : String(filters.genreId);
    }
    if (directorId) {
      if (type === "movie") p["with_crew"] = String(directorId);
      else p["with_people"] = String(directorId);
    }
    if (actorId) {
      if (type === "movie") p["with_cast"] = String(actorId);
      else p["with_people"] = String(actorId);
    }
    if (filters.country && filters.country !== "ALL") {
      p["with_origin_country"] = filters.country;
    }
    if (filters.minRating && filters.minRating > 0) {
      p["vote_average.gte"] = String(filters.minRating);
      p["vote_count.gte"] = filters.minRating >= 8 ? "100" : "30";
    } else if (sortBy === "vote_average.desc") {
      p["vote_count.gte"] =
        directorId || actorId || (filters.country && filters.country !== "ALL")
          ? "50"
          : "200";
    }

    const isMovie = type === "movie";
    const startKey = isMovie ? "primary_release_date.gte" : "first_air_date.gte";
    const endKey = isMovie ? "primary_release_date.lte" : "first_air_date.lte";

    if (filters.era) {
      if (filters.era === "new") {
        p[startKey] = "2024-01-01";
        p[endKey] = "2026-12-31";
      } else if (filters.era === "2020s") {
        p[startKey] = "2020-01-01";
        p[endKey] = "2029-12-31";
      } else if (filters.era === "2010s") {
        p[startKey] = "2010-01-01";
        p[endKey] = "2019-12-31";
      } else if (filters.era === "2000s") {
        p[startKey] = "2000-01-01";
        p[endKey] = "2009-12-31";
      } else if (filters.era === "1990s") {
        p[startKey] = "1990-01-01";
        p[endKey] = "1999-12-31";
      } else if (filters.era === "classics") {
        p[endKey] = "1989-12-31";
      }
    } else if (sortBy === "primary_release_date.desc") {
      p[endKey] = new Date().toISOString().slice(0, 10);
    }

    return p;
  };

  try {
    let items: MediaItem[] = [];
    let totalPages = 1;

    if (mediaType === "movie") {
      const res = await tmdbFetch<{ results: any[]; total_pages?: number }>(
        "/discover/movie",
        buildParams("movie")
      );
      items = (res.results || [])
        .map((r) => mapRawItem(r, "movie"))
        .filter((item) => Boolean(item.posterPath));
      totalPages = Math.min(500, Math.max(1, res.total_pages || 1));
    } else if (mediaType === "tv") {
      const res = await tmdbFetch<{ results: any[]; total_pages?: number }>(
        "/discover/tv",
        buildParams("tv")
      );
      items = (res.results || [])
        .map((r) => mapRawItem(r, "tv"))
        .filter((item) => Boolean(item.posterPath));
      totalPages = Math.min(500, Math.max(1, res.total_pages || 1));
    } else {
      const skipTvForGenre =
        Boolean(filters.genreId) &&
        mapGenreIdsForMediaType([filters.genreId!], "tv").length === 0;
      const [mRes, tRes] = await Promise.all([
        tmdbFetch<{ results: any[]; total_pages?: number }>(
          "/discover/movie",
          buildParams("movie")
        ),
        actorId || directorId || skipTvForGenre
          ? Promise.resolve({ results: [] as any[], total_pages: 0 })
          : tmdbFetch<{ results: any[]; total_pages?: number }>(
              "/discover/tv",
              buildParams("tv")
            ),
      ]);
      const movieItems = (mRes.results || []).map((r) => mapRawItem(r, "movie"));
      const tvItems = (tRes.results || []).map((r) => mapRawItem(r, "tv"));
      const combined = [...movieItems, ...tvItems].filter((item) =>
        Boolean(item.posterPath)
      );

      if (sortBy === "vote_average.desc") {
        items = combined.sort((a, b) => b.voteAverage - a.voteAverage);
      } else if (sortBy === "primary_release_date.desc") {
        items = combined.sort((a, b) =>
          (b.releaseDate || "").localeCompare(a.releaseDate || "")
        );
      } else {
        items = combined.sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
      }

      totalPages = Math.min(
        500,
        Math.max(1, mRes.total_pages || 1, tRes.total_pages || 0)
      );
    }

    return {
      results: items,
      page,
      totalPages,
      hasMore: page < totalPages && items.length > 0,
    };
  } catch (err) {
    console.error("Error discovering media:", err);
    return { results: [], page, totalPages: 1, hasMore: false };
  }
}

export interface CollectionEntryResolution {
  action: "swap" | "note";
  targetMovieId: number;
  targetTitle: string;
  partNumber: number;
  totalParts: number;
  collectionName: string;
  originalMatchedTitle: string;
  seriesNote: string;
}

/**
 * Checks a TMDB movie collection so sequential sequels aren't recommended before earlier unwatched parts.
 * Swaps e.g. "Dune: Part Two" -> "Dune" if Part 1 is unwatched, and provides a helpful series note.
 */
export async function resolveCollectionEntry(params: {
  collectionId: number;
  currentMovieId: number;
  isWatched: (movieId: number, title?: string, origTitle?: string) => boolean;
  isExcluded?: (movieId: number) => boolean;
}): Promise<CollectionEntryResolution | null> {
  try {
    const colData = await tmdbFetch<any>(`/collection/${params.collectionId}`);
    if (!colData || !Array.isArray(colData.parts)) return null;

    const today = new Date().toISOString().slice(0, 10);
    const releasedParts: any[] = colData.parts
      .filter((p: any) => {
        const d = (p.release_date || "").trim();
        return Boolean(d && d <= today && (p.vote_count || 0) >= 80 && (p.vote_average || 0) >= 5.5);
      })
      .sort((a: any, b: any) =>
        (a.release_date || "9999").localeCompare(b.release_date || "9999")
      );

    // Only auto-sequence focused multi-part series (2..10 released films), skip mega-anthologies
    if (releasedParts.length < 2 || releasedParts.length > 10) return null;

    const currentIndex = releasedParts.findIndex((p) => p.id === params.currentMovieId);
    if (currentIndex === -1) return null;

    const rawColName = String(colData.name || "").trim();
    const cleanColName = rawColName
      .replace(/\s*(Filmreihe|Collection|Reihe)$/i, "")
      .trim() || rawColName;
    const totalParts = releasedParts.length;
    const currentPart = releasedParts[currentIndex];
    const currentTitle = currentPart.title || currentPart.original_title || "Fortsetzung";

    // Look for the earliest unwatched part before the recommended sequel
    if (currentIndex > 0) {
      for (let i = 0; i < currentIndex; i++) {
        const part = releasedParts[i];
        const partTitle = part.title || part.original_title || "";
        if (params.isWatched(part.id, part.title, part.original_title)) continue;
        if (params.isExcluded && params.isExcluded(part.id)) continue;
        if ((part.vote_count || 0) < 150 || (part.vote_average || 0) < 6.3) continue;

        const partNumber = i + 1;
        const seriesNote =
          partNumber === 1
            ? `🎬 Teil 1/${totalParts} der „${cleanColName}“-Reihe: Da du den ersten Teil noch nicht gesehen hast, schlagen wir ihn statt „${currentTitle}“ vor – die ganze Filmreihe könnte was für dich sein!`
            : `🎬 Teil ${partNumber}/${totalParts} der „${cleanColName}“-Reihe: Nächster ungesehener Teil vor „${currentTitle}“ – die Filmreihe könnte was für dich sein!`;

        return {
          action: "swap",
          targetMovieId: part.id,
          targetTitle: partTitle,
          partNumber,
          totalParts,
          collectionName: cleanColName,
          originalMatchedTitle: currentTitle,
          seriesNote,
        };
      }
    }

    // If Part 1 itself is recommended and no sequel was watched yet, add a helpful series hint
    if (currentIndex === 0) {
      const anyWatched = releasedParts.some((p) =>
        params.isWatched(p.id, p.title, p.original_title)
      );
      if (!anyWatched) {
        return {
          action: "note",
          targetMovieId: params.currentMovieId,
          targetTitle: currentTitle,
          partNumber: 1,
          totalParts,
          collectionName: cleanColName,
          originalMatchedTitle: currentTitle,
          seriesNote: `🎬 Start der „${cleanColName}“-Reihe (${totalParts} Filme) – die ganze Filmreihe könnte was für dich sein!`,
        };
      }
    }

    return null;
  } catch {
    return null;
  }
}

export async function getMediaDetails(id: number, mediaType: "movie" | "tv"): Promise<MediaDetails> {
  const data = await tmdbFetch<any>(`/${mediaType}/${id}`, {
    append_to_response: "credits,videos,watch/providers,external_ids,similar",
  });

  // If overview is empty in German, fetch English fallback
  let overview = data.overview || "";
  let videosList: any[] = data.videos?.results || [];
  if (!overview || videosList.length === 0) {
    try {
      const enData = await tmdbFetch<any>(`/${mediaType}/${id}`, {
        language: "en-US",
        append_to_response: "videos",
      });
      if (!overview && enData.overview) overview = enData.overview;
      if (videosList.length === 0 && enData.videos?.results) {
        videosList = enData.videos.results;
      }
    } catch {
      // ignore fallback error
    }
  }

  const directorObj =
    mediaType === "movie"
      ? (data.credits?.crew || []).find((c: any) => c.job === "Director")
      : (data.created_by || [])[0];

  const cast = (data.credits?.cast || []).slice(0, 10).map((c: any) => ({
    id: c.id,
    name: c.name,
    character: c.character || "",
    profilePath: c.profile_path || null,
  }));

  const trailer =
    videosList.find((v: any) => v.site === "YouTube" && v.type === "Trailer") ||
    videosList.find((v: any) => v.site === "YouTube");

  // Parse Watch Providers across ALL countries for VPN + DE
  const rawProvidersByCountry: Record<string, any> = data["watch/providers"]?.results || {};

  const deRaw = rawProvidersByCountry["DE"] || {};
  const watchProvidersDE: CountryWatchData = {
    countryCode: "DE",
    countryName: "Deutschland",
    flag: "🇩🇪",
    link: deRaw.link,
    flatrate: deRaw.flatrate || [],
    free: [...(deRaw.free || []), ...(deRaw.ads || [])],
    rent: deRaw.rent || [],
    buy: deRaw.buy || [],
  };

  // Aggregate global VPN providers (flatrate & free across all countries)
  const providerMap = new Map<string, GlobalProviderVpnMatch>();
  const allCountriesFlatrate: CountryWatchData[] = [];

  for (const [countryCode, countryData] of Object.entries(rawProvidersByCountry)) {
    const cInfo = getCountryInfo(countryCode);
    const flatrateList: WatchProviderItem[] = countryData.flatrate || [];
    const freeList: WatchProviderItem[] = [...(countryData.free || []), ...(countryData.ads || [])];

    if (flatrateList.length > 0 || freeList.length > 0) {
      allCountriesFlatrate.push({
        countryCode,
        countryName: cInfo.name,
        flag: cInfo.flag,
        link: countryData.link,
        flatrate: flatrateList,
        free: freeList,
        rent: countryData.rent || [],
        buy: countryData.buy || [],
      });
    }

    const combinedStream = [
      ...flatrateList.map((p) => ({ ...p, streamType: "flatrate" as const })),
      ...freeList.map((p) => ({ ...p, streamType: "free" as const })),
    ];

    for (const p of combinedStream) {
      // Skip "With Ads" duplicate or Amazon Channel add-ons if main provider exists
      if (p.provider_name.toLowerCase().includes("amazon channel")) continue;
      if (p.provider_name.toLowerCase().includes("apple tv channel")) continue;

      const { key, displayName } = normalizeProviderKey(p.provider_name);
      let existing = providerMap.get(key);
      if (!existing) {
        existing = {
          providerName: displayName,
          normalizedKey: key,
          logoPath: p.logo_path,
          countries: [],
        };
        providerMap.set(key, existing);
      }
      if (!existing.countries.some((c) => c.code === countryCode)) {
        existing.countries.push({
          code: countryCode,
          name: cInfo.name,
          flag: cInfo.flag,
          type: p.streamType,
          link: countryData.link,
        });
      }
    }
  }

  // Sort countries inside each provider by priority (DE, AT, CH, US, GB, JP, CA, etc.)
  for (const match of providerMap.values()) {
    match.countries.sort((a, b) => {
      const pA = getCountryInfo(a.code).priority;
      const pB = getCountryInfo(b.code).priority;
      if (pA !== pB) return pA - pB;
      return a.name.localeCompare(b.name);
    });
  }

  allCountriesFlatrate.sort((a, b) => {
    const pA = getCountryInfo(a.countryCode).priority;
    const pB = getCountryInfo(b.countryCode).priority;
    if (pA !== pB) return pA - pB;
    return a.countryName.localeCompare(b.countryName);
  });

  // Sort VPN providers so the major streaming services come first
  const popularOrder = POPULAR_SUBSCRIPTIONS.map((s) => s.key);
  const vpnProviders = Array.from(providerMap.values()).sort((a, b) => {
    const idxA = popularOrder.indexOf(a.normalizedKey);
    const idxB = popularOrder.indexOf(b.normalizedKey);
    if (idxA !== -1 && idxB !== -1) return idxA - idxB;
    if (idxA !== -1) return -1;
    if (idxB !== -1) return 1;
    return b.countries.length - a.countries.length;
  });

  const baseItem = mapRawItem(data, mediaType);

  // Fetch franchise collection parts if this movie belongs to a film series
  let collection: MediaCollectionInfo | null = null;
  if (mediaType === "movie" && data.belongs_to_collection?.id) {
    try {
      const colData = await tmdbFetch<any>(`/collection/${data.belongs_to_collection.id}`);
      if (colData && Array.isArray(colData.parts)) {
        const today = new Date().toISOString().slice(0, 10);
        const sortedParts: MediaCollectionPart[] = colData.parts
          .map((p: any) => {
            const partDate = (p.release_date || "").trim();
            const partYear = partDate ? partDate.slice(0, 4) : "";
            const isPartFuture = Boolean(partDate && partDate > today);
            const isPartNoDate = !partDate && (p.vote_count === 0 || !p.vote_count);
            const isPartUpcoming = isPartFuture || isPartNoDate;

            return {
              id: p.id,
              mediaType: "movie" as const,
              title: p.title || p.name || "",
              posterPath: p.poster_path || null,
              backdropPath: p.backdrop_path || null,
              releaseYear: partYear,
              releaseDate: partDate || undefined,
              isUpcoming: isPartUpcoming,
              voteAverage:
                typeof p.vote_average === "number" ? Math.round(p.vote_average * 10) / 10 : 0,
              overview: p.overview || "",
            };
          })
          .sort((a: MediaCollectionPart, b: MediaCollectionPart) => {
            const yA = parseInt(a.releaseYear, 10) || 9999;
            const yB = parseInt(b.releaseYear, 10) || 9999;
            return yA - yB;
          });

        collection = {
          id: colData.id,
          name: colData.name || data.belongs_to_collection.name,
          overview: colData.overview || "",
          posterPath: colData.poster_path || data.belongs_to_collection.poster_path || null,
          backdropPath: colData.backdrop_path || data.belongs_to_collection.backdrop_path || null,
          parts: sortedParts,
        };
      }
    } catch (colErr) {
      console.error("Error fetching collection details:", colErr);
    }
  }

  return {
    ...baseItem,
    overview: overview || baseItem.overview,
    runtime: data.runtime || (data.episode_run_time ? data.episode_run_time[0] : undefined),
    numberOfSeasons: data.number_of_seasons,
    numberOfEpisodes: data.number_of_episodes,
    seasons: Array.isArray(data.seasons)
      ? data.seasons
          .filter((s: any) => s.season_number > 0)
          .map((s: any) => ({
            id: s.id,
            name: s.name || `Staffel ${s.season_number}`,
            seasonNumber: s.season_number,
            episodeCount: s.episode_count,
            posterPath: s.poster_path || null,
          }))
      : undefined,
    genres: data.genres || [],
    tagline: data.tagline || "",
    imdbId: data.external_ids?.imdb_id || data.imdb_id,
    director: directorObj?.name,
    cast,
    trailerKey: trailer?.key,
    watchProvidersDE,
    vpnProviders,
    allCountriesFlatrate,
    similar: (data.similar?.results || []).slice(0, 8).map((s: any) => mapRawItem(s, mediaType)),
    collection,
  };
}

export interface PersonSearchResult {
  id: number;
  name: string;
  profilePath: string | null;
  knownFor: string;
  department?: string;
  popularity?: number;
}

export interface PersonCastCredit extends MediaItem {
  character?: string;
  episodeCount?: number;
  isSelf?: boolean;
}

export interface PersonCrewCredit extends MediaItem {
  job: string;
  department: string;
}

export interface PersonWorkCredit extends MediaItem {
  character?: string;
  characters?: string[];
  jobs?: string[];
  departments?: string[];
  isDirector?: boolean;
  isWriter?: boolean;
  isProducer?: boolean;
  isActor?: boolean;
  isSelf?: boolean;
  isTalkShow?: boolean;
  roleSummary: string;
}

export interface PersonDetails {
  id: number;
  name: string;
  biography: string;
  birthday: string | null;
  deathday: string | null;
  placeOfBirth: string | null;
  profilePath: string | null;
  knownForDepartment: string;
  alsoKnownAs: string[];
  imdbId: string | null;
  popularity: number;
  cast: PersonCastCredit[];
  crew: PersonCrewCredit[];
  works: PersonWorkCredit[];
}

export function isTalkShowOrVariety(item: {
  mediaType: "movie" | "tv";
  genreIds?: number[];
  title?: string;
  originalTitle?: string;
  character?: string;
}): boolean {
  if (item.mediaType !== "tv") return false;

  const gIds = item.genreIds || [];
  if (gIds.includes(10767)) return true; // Talk
  if (gIds.includes(10763) && !gIds.includes(35)) return true; // News without scripted Comedy

  const char = (item.character || "").toLowerCase();
  if (gIds.includes(10764) && /self|guest|himself|herself|er selbst|sie selbst|gast/i.test(char)) {
    return true;
  }

  const title = (item.title || item.originalTitle || "").toLowerCase();
  const talkPatterns = [
    /tonight show/i,
    /late night/i,
    /late show/i,
    /late late show/i,
    /daily show/i,
    /graham norton/i,
    /jimmy kimmel/i,
    /el hormiguero/i,
    /jennifer hudson/i,
    /cbs news sunday/i,
    /cbs morning/i,
    /good morning america/i,
    /today show|today with|^today\b/i,
    /kelly clarkson/i,
    /ellen degeneres/i,
    /conan/i,
    /jeopardy/i,
    /wheel of fortune/i,
    /talk show/i,
    /the view/i,
    /live with kelly/i,
    /last week tonight/i,
    /colbert/i,
    /letterman/i,
    /ferguson/i,
    /seth meyers/i,
    /chelsea lately/i,
  ];

  return talkPatterns.some((pattern) => pattern.test(title));
}

export async function searchPersons(query: string): Promise<PersonSearchResult[]> {
  if (!query.trim()) return [];
  try {
    const data = await tmdbFetch<{ results: any[] }>("/search/person", {
      query: query.trim(),
      include_adult: "false",
    });
    const results = (data.results || []).map((p) => ({
      id: p.id,
      name: p.name,
      profilePath: p.profile_path || null,
      department: p.known_for_department || "Acting",
      popularity: p.popularity || 0,
      knownFor: (p.known_for || [])
        .map((k: any) => k.title || k.name)
        .filter(Boolean)
        .slice(0, 3)
        .join(", "),
    }));

    // Prioritize results with a profile picture, then by popularity
    return results
      .sort((a, b) => {
        if (a.profilePath && !b.profilePath) return -1;
        if (!a.profilePath && b.profilePath) return 1;
        return (b.popularity || 0) - (a.popularity || 0);
      })
      .slice(0, 16);
  } catch (err) {
    console.error("searchPersons error:", err);
    return [];
  }
}

export async function getPersonDetails(id: number): Promise<PersonDetails | null> {
  if (!id || isNaN(id)) return null;
  try {
    const data = await tmdbFetch<any>(`/person/${id}`, {
      append_to_response: "combined_credits,external_ids",
    });

    if (!data || !data.id) return null;

    let biography = data.biography || "";
    if (!biography.trim()) {
      try {
        const enData = await tmdbFetch<any>(`/person/${id}`, {
          language: "en-US",
        });
        if (enData?.biography) biography = enData.biography;
      } catch (err) {
        // ignore fallback error
      }
    }

    // Helper to translate jobs to German
    const translateJobName = (job: string): string => {
      switch (job) {
        case "Director":
          return "Regie";
        case "Screenplay":
        case "Writer":
          return "Drehbuch";
        case "Story":
          return "Story";
        case "Producer":
          return "Produktion";
        case "Executive Producer":
          return "Executive Producer";
        case "Creator":
          return "Serienschöpfer";
        case "Director of Photography":
          return "Kamera";
        case "Original Music Composer":
        case "Music":
          return "Filmmusik";
        case "Editor":
          return "Schnitt";
        case "Costume Design":
          return "Kostümbild";
        case "Production Design":
          return "Szenenbild";
        default:
          return job;
      }
    };

    // Process Cast Credits (deduplicated by media item)
    const seenCastKeys = new Set<string>();
    const castCredits: PersonCastCredit[] = [];
    const rawCast: any[] = data.combined_credits?.cast || [];

    for (const raw of rawCast) {
      const mediaType: "movie" | "tv" =
        raw.media_type === "tv" || raw.first_air_date ? "tv" : "movie";
      const key = `${mediaType}-${raw.id}`;
      if (seenCastKeys.has(key)) continue;
      seenCastKeys.add(key);

      const character = (raw.character || "").trim();
      const isSelf =
        /^(self|himself|herself|themselves|narrator)/i.test(character) ||
        (Array.isArray(raw.genre_ids) &&
          (raw.genre_ids.includes(10767) || raw.genre_ids.includes(10763)));

      const baseItem = mapRawItem(raw, mediaType);
      castCredits.push({
        ...baseItem,
        character: character || undefined,
        episodeCount: raw.episode_count || undefined,
        isSelf,
      });
    }

    // Process Crew Credits (deduplicated per media item, aggregating jobs)
    const seenCrewKeys = new Set<string>();
    const crewCredits: PersonCrewCredit[] = [];
    const rawCrew: any[] = data.combined_credits?.crew || [];

    for (const raw of rawCrew) {
      const mediaType: "movie" | "tv" =
        raw.media_type === "tv" || raw.first_air_date ? "tv" : "movie";
      const key = `${mediaType}-${raw.id}`;
      const job = raw.job || raw.department || "Crew";

      if (seenCrewKeys.has(key)) {
        const existing = crewCredits.find(
          (c) => c.id === raw.id && c.mediaType === mediaType
        );
        if (existing && !existing.job.includes(job)) {
          existing.job = `${existing.job}, ${job}`;
        }
        continue;
      }
      seenCrewKeys.add(key);

      const baseItem = mapRawItem(raw, mediaType);
      crewCredits.push({
        ...baseItem,
        job,
        department: raw.department || "Crew",
      });
    }

    // Consolidated & deduplicated works map (every movie & show appears exactly once)
    const worksMap = new Map<string, PersonWorkCredit>();

    for (const raw of rawCast) {
      const mediaType: "movie" | "tv" =
        raw.media_type === "tv" || raw.first_air_date ? "tv" : "movie";
      const key = `${mediaType}-${raw.id}`;
      const character = (raw.character || "").trim();
      const isSelf =
        /^(self|himself|herself|themselves|narrator)/i.test(character) ||
        (Array.isArray(raw.genre_ids) &&
          (raw.genre_ids.includes(10767) || raw.genre_ids.includes(10763)));
      const isTalk = isTalkShowOrVariety({
        mediaType,
        genreIds: raw.genre_ids,
        title: raw.title || raw.name,
        originalTitle: raw.original_title || raw.original_name,
        character,
      });

      const baseItem = mapRawItem(raw, mediaType);

      if (!worksMap.has(key)) {
        worksMap.set(key, {
          ...baseItem,
          character: character || undefined,
          characters: character ? [character] : [],
          jobs: [],
          departments: [],
          isDirector: false,
          isWriter: false,
          isProducer: false,
          isActor: true,
          isSelf,
          isTalkShow: isTalk,
          roleSummary: "",
        });
      } else {
        const existing = worksMap.get(key)!;
        existing.isActor = true;
        if (character && !existing.characters?.includes(character)) {
          existing.characters?.push(character);
        }
        if (!isSelf) existing.isSelf = false;
        if (!isTalk) existing.isTalkShow = false;
      }
    }

    for (const raw of rawCrew) {
      const mediaType: "movie" | "tv" =
        raw.media_type === "tv" || raw.first_air_date ? "tv" : "movie";
      const key = `${mediaType}-${raw.id}`;
      const job = raw.job || raw.department || "Crew";
      const department = raw.department || "Crew";
      const isDir = job === "Director" || department === "Directing";
      const isWri =
        job === "Writer" ||
        job === "Screenplay" ||
        job === "Story" ||
        department === "Writing";
      const isProd =
        job === "Producer" ||
        job === "Executive Producer" ||
        department === "Production";
      const isTalk = isTalkShowOrVariety({
        mediaType,
        genreIds: raw.genre_ids,
        title: raw.title || raw.name,
        originalTitle: raw.original_title || raw.original_name,
      });

      const baseItem = mapRawItem(raw, mediaType);

      if (!worksMap.has(key)) {
        worksMap.set(key, {
          ...baseItem,
          character: undefined,
          characters: [],
          jobs: [job],
          departments: [department],
          isDirector: isDir,
          isWriter: isWri,
          isProducer: isProd,
          isActor: false,
          isSelf: false,
          isTalkShow: isTalk,
          roleSummary: "",
        });
      } else {
        const existing = worksMap.get(key)!;
        if (!existing.jobs?.includes(job)) existing.jobs?.push(job);
        if (!existing.departments?.includes(department))
          existing.departments?.push(department);
        if (isDir) existing.isDirector = true;
        if (isWri) existing.isWriter = true;
        if (isProd) existing.isProducer = true;
      }
    }

    // Helper to format character/appearance
    const formatCharacterRole = (char: string): string => {
      const c = char.trim();
      if (!c) return "Schauspiel";
      if (/^self\s*-\s*host/i.test(c) || /^host/i.test(c)) return "Host / Moderation";
      if (/^self\s*-\s*presenter/i.test(c) || /^presenter/i.test(c)) return "Präsentation";
      if (/^self\s*-\s*guest/i.test(c) || /^guest/i.test(c)) return "Gast";
      if (/^narrator/i.test(c)) return "Erzähler:in";
      if (/archive/i.test(c)) return "Archivmaterial";
      if (/^(self|himself|herself|themselves)/i.test(c)) return "Er/Sie selbst";
      return `als ${c}`;
    };

    // Compute unified role summaries (e.g. "Regie, Drehbuch & als Jimmie Dimmick")
    const works: PersonWorkCredit[] = Array.from(worksMap.values()).map(
      (item) => {
        const parts: string[] = [];
        if (item.isDirector) parts.push("Regie");
        if (item.isWriter) parts.push("Drehbuch");
        if (item.isProducer && !item.isDirector && !item.isWriter)
          parts.push("Produktion");

        const rawChar = (item.characters || [])[0];
        if (rawChar) {
          parts.push(formatCharacterRole(rawChar));
        } else if (item.isActor && parts.length === 0) {
          parts.push("Schauspiel");
        }

        if (parts.length === 0 && item.jobs && item.jobs.length > 0) {
          const translated = Array.from(
            new Set(item.jobs.map(translateJobName))
          );
          parts.push(translated.slice(0, 2).join(" & "));
        }

        let roleSummary = "Beteiligt";
        if (parts.length === 1) {
          roleSummary = parts[0];
        } else if (parts.length === 2) {
          roleSummary = `${parts[0]} & ${parts[1]}`;
        } else if (parts.length > 2) {
          roleSummary = `${parts.slice(0, -1).join(", ")} & ${
            parts[parts.length - 1]
          }`;
        }

        return {
          ...item,
          roleSummary,
        };
      }
    );

    // Sort by popularity descending
    works.sort((a, b) => (b.popularity || 0) - (a.popularity || 0));

    return {
      id: data.id,
      name: data.name || "Unbekannte Person",
      biography,
      birthday: data.birthday || null,
      deathday: data.deathday || null,
      placeOfBirth: data.place_of_birth || null,
      profilePath: data.profile_path || null,
      knownForDepartment: data.known_for_department || "Acting",
      alsoKnownAs: data.also_known_as || [],
      imdbId: data.external_ids?.imdb_id || null,
      popularity: data.popularity || 0,
      cast: castCredits,
      crew: crewCredits,
      works,
    };
  } catch (err) {
    console.error(`getPersonDetails(${id}) error:`, err);
    return null;
  }
}

export interface DeStreamingProvider {
  key: string;
  displayName: string;
  logoPath: string | null;
  color: string;
  streamType: "flatrate" | "free";
}

const SUB_COLOR_BY_KEY = new Map(POPULAR_SUBSCRIPTIONS.map((s) => [s.key, s.color]));

/**
 * Normalizes and deduplicates German flatrate/free streaming providers from TMDB's `watch/providers` country entry.
 */
export function extractDeStreamingProviders(deRaw: any): DeStreamingProvider[] {
  if (!deRaw) return [];
  const combined: Array<WatchProviderItem & { streamType: "flatrate" | "free" }> = [
    ...(deRaw.flatrate || []).map((p: WatchProviderItem) => ({ ...p, streamType: "flatrate" as const })),
    ...(deRaw.free || []).map((p: WatchProviderItem) => ({ ...p, streamType: "free" as const })),
    ...(deRaw.ads || []).map((p: WatchProviderItem) => ({ ...p, streamType: "free" as const })),
  ];

  const byKey = new Map<string, DeStreamingProvider>();
  for (const p of combined) {
    if (!p?.provider_name) continue;
    const lower = p.provider_name.toLowerCase();
    if (lower.includes("amazon channel") || lower.includes("apple tv channel")) continue;

    const { key, displayName } = normalizeProviderKey(p.provider_name);
    if (!byKey.has(key)) {
      byKey.set(key, {
        key,
        displayName,
        logoPath: p.logo_path || null,
        color: SUB_COLOR_BY_KEY.get(key) || "#f59e0b",
        streamType: p.streamType,
      });
    }
  }
  return Array.from(byKey.values());
}

/**
 * Fetches current German streaming availability (`flatrate` + `free`) for a TMDB movie or TV series.
 */
export async function fetchDeStreamingProviders(
  id: number,
  mediaType: "movie" | "tv"
): Promise<DeStreamingProvider[]> {
  const data = await tmdbFetch<any>(`/${mediaType}/${id}/watch/providers`, {});
  return extractDeStreamingProviders(data?.results?.DE);
}

