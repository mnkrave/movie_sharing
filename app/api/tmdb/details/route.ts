import { NextResponse } from "next/server";
import { requireUserSession } from "@/lib/auth";
import { getMediaDetails } from "@/lib/tmdb";
import { enrichDetailsWithVerifiedDeStreaming } from "@/lib/streaming-availability";

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_ANON = 45;
const RATE_LIMIT_MAX_AUTH = 120;
const MAX_RATE_LIMIT_ENTRIES = 2_000;
const requestLog = new Map<string, { count: number; resetAt: number }>();

function getClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  return req.headers.get("x-real-ip")?.trim().slice(0, 64) || "unknown";
}

function checkDetailsRateLimit(key: string, maxRequests: number): boolean {
  const now = Date.now();
  const entry = requestLog.get(key);
  if (!entry || entry.resetAt <= now) {
    if (!entry && requestLog.size >= MAX_RATE_LIMIT_ENTRIES) {
      const oldestKey = requestLog.keys().next().value;
      if (oldestKey !== undefined) requestLog.delete(oldestKey);
    }
    requestLog.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  if (entry.count >= maxRequests) return false;
  entry.count += 1;
  return true;
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const rawId = searchParams.get("id");
  const id = rawId ? Number(rawId) : NaN;
  const type = searchParams.get("type") || "movie";

  if (
    !Number.isInteger(id) ||
    id <= 0 ||
    id > 2_147_483_647 ||
    (type !== "movie" && type !== "tv")
  ) {
    return NextResponse.json({ error: "Invalid parameters" }, { status: 400 });
  }

  const auth = await requireUserSession();
  const rateKey = auth ? `user:${auth.userId}` : `ip:${getClientIp(req)}`;
  const maxRequests = auth ? RATE_LIMIT_MAX_AUTH : RATE_LIMIT_MAX_ANON;
  if (!checkDetailsRateLimit(rateKey, maxRequests)) {
    return NextResponse.json(
      { error: "Too many requests" },
      { status: 429, headers: { "Retry-After": "60", "Cache-Control": "private, no-store" } }
    );
  }

  try {
    const rawDetails = await getMediaDetails(id, type);
    const details = await enrichDetailsWithVerifiedDeStreaming(rawDetails, {
      allowExternalFetch: Boolean(auth),
    });
    const isPubliclyCacheable =
      Boolean(auth) && details.watchProvidersDE.source === "streaming_availability";
    return NextResponse.json(details, {
      headers: {
        "Cache-Control": isPubliclyCacheable
          ? "public, s-maxage=1800, stale-while-revalidate=3600"
          : "private, no-store",
      },
    });
  } catch (error) {
    console.error("Error fetching media details:", error);
    return NextResponse.json({ error: "Failed to load media details" }, { status: 500 });
  }
}
