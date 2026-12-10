/** Shared client- and server-safe constants and validation helpers. */

export const SUPER_ADMIN_EMAIL = "lukasreinle0@gmail.com";

export function isSessionAdmin(
  session: { user?: { email?: string | null; role?: string | null } | null } | null | undefined
): boolean {
  return (
    session?.user?.email?.toLowerCase() === SUPER_ADMIN_EMAIL ||
    session?.user?.role === "ADMIN"
  );
}

export function isValidEmailAddress(raw: string): boolean {
  const email = raw.trim().toLowerCase();
  if (!email || email.length > 254 || /[\s\r\n]/.test(email)) return false;
  const parts = email.split("@");
  if (parts.length !== 2) return false;
  const [local, domain] = parts;
  if (!local || local.length > 64 || !domain || domain.length > 253) return false;
  if (local.startsWith(".") || local.endsWith(".") || local.includes("..")) return false;
  if (domain.startsWith(".") || domain.endsWith(".") || domain.includes("..")) return false;
  if (!/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/.test(local)) return false;
  const labels = domain.split(".");
  if (labels.length < 2 || labels[labels.length - 1].length < 2) return false;
  return labels.every((lbl) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(lbl));
}

const CONTROL_CHARS_RE = /[\u0000-\u001F\u007F-\u009F\u202A-\u202E\u2066-\u2069]/g;
const EMOJI_GRAPHEME_RE =
  /(?:\p{Extended_Pictographic}|\p{Regional_Indicator}{2}|[#*0-9]\uFE0F?\u20E3)/u;

let cachedGraphemeSegmenter: Intl.Segmenter | null | undefined;

function getGraphemeSegmenter(): Intl.Segmenter | null {
  if (cachedGraphemeSegmenter !== undefined) return cachedGraphemeSegmenter;
  cachedGraphemeSegmenter =
    typeof Intl !== "undefined" && typeof Intl.Segmenter === "function"
      ? new Intl.Segmenter(undefined, { granularity: "grapheme" })
      : null;
  return cachedGraphemeSegmenter;
}

const MAX_EMOJI_INPUT_CHARS = 256;

function boundCleanEmojiInput(raw: string, fromEnd: boolean): string {
  let slice = raw;
  if (raw.length > MAX_EMOJI_INPUT_CHARS) {
    if (fromEnd) {
      let start = raw.length - MAX_EMOJI_INPUT_CHARS;
      const code = raw.charCodeAt(start);
      if (code >= 0xdc00 && code <= 0xdfff) start += 1;
      slice = raw.slice(start);
    } else {
      let end = MAX_EMOJI_INPUT_CHARS;
      const code = raw.charCodeAt(end - 1);
      if (code >= 0xd800 && code <= 0xdbff) end -= 1;
      slice = raw.slice(0, end);
    }
  }
  return slice.replace(CONTROL_CHARS_RE, "").trim();
}

function findEmojiGrapheme(raw: string | undefined | null, fromEnd: boolean): string | null {
  if (typeof raw !== "string") return null;
  const cleaned = boundCleanEmojiInput(raw, fromEnd);
  if (!cleaned) return null;
  const segmenter = getGraphemeSegmenter();
  const iter: Iterable<string> = segmenter
    ? (function* () {
        for (const part of segmenter.segment(cleaned)) yield part.segment;
      })()
    : cleaned;
  let match: string | null = null;
  for (const g of iter) {
    if (g.length <= 24 && EMOJI_GRAPHEME_RE.test(g)) {
      if (!fromEnd) return g;
      match = g;
    }
  }
  return match;
}

/** Returns the last valid emoji grapheme in `raw` (for instant replacement in inputs), or null. */
export function extractLastEmoji(raw: string): string | null {
  return findEmojiGrapheme(raw, true);
}

/** Returns the first valid emoji grapheme in `raw`, or `fallback` if none is present. */
export function sanitizeEmoji(raw: string | undefined | null, fallback = "🎬"): string {
  return findEmojiGrapheme(raw, false) ?? fallback;
}
