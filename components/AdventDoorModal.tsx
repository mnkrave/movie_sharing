"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSession } from "next-auth/react";
import {
  Bookmark,
  Check,
  Clock,
  Film,
  Info,
  LogIn,
  Sparkles,
  Star,
  Tv,
  X,
} from "lucide-react";
import { BottomSheetDialog } from "./BottomSheetDialog";
import { AdventMotifSvg, FairyLightsPerimeterFrame } from "./AdventThemeOrnament";
import { useMedia } from "./MediaContext";
import { AdventEntry, toMediaItem } from "@/lib/advent";
import { resolveItemGenres } from "@/lib/tmdb";
import { isCurrentUserMatch } from "@/lib/auth-match";

interface AdventDoorModalProps {
  entry: AdventEntry | null;
  onClose: () => void;
}

interface InlineNotice {
  type: "login" | "success" | "error";
  text: string;
}

function HollyCornerAccent({ flip = false }: { flip?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute top-0 ${
        flip ? "right-0 scale-x-[-1]" : "left-0"
      } z-30 w-10 h-10 opacity-90`}
    >
      <svg viewBox="0 0 40 40" fill="none" className="w-full h-full">
        <path d="M2 2C12 3 18 8 22 16C13 15 6 11 2 2Z" fill="#166534" />
        <path d="M2 2C4 12 9 18 16 22C15 13 10 6 2 2Z" fill="#15803D" />
        <circle cx="8" cy="8" r="2.4" fill="#DC2626" />
        <circle cx="12.5" cy="6" r="2" fill="#EF4444" />
        <circle cx="6.2" cy="12.5" r="2" fill="#B91C1C" />
      </svg>
    </span>
  );
}

export function AdventDoorModal({ entry, onClose }: AdventDoorModalProps) {
  const { data: session } = useSession();
  const { communityData, updateMediaStatus, openMediaModal } = useMedia();
  const [inlineNotice, setInlineNotice] = useState<InlineNotice | null>(null);

  useEffect(() => {
    setInlineNotice(null);
  }, [entry?.day]);

  const myUserId = (session?.user as any)?.id as string | undefined;

  const myStatus = useMemo(() => {
    if (!entry || !session?.user) return undefined;
    return communityData.mediaStatuses.find(
      (m) =>
        m.tmdbId === entry.tmdbId &&
        m.mediaType === entry.mediaType &&
        isCurrentUserMatch(
          { userId: myUserId, name: session.user?.name, email: session.user?.email },
          { userId: m.userId, userName: m.userName }
        )
    );
  }, [communityData.mediaStatuses, entry, myUserId, session?.user]);

  if (!entry) return null;

  const isWatched = myStatus?.status === "WATCHED";
  const isWatchlist = myStatus?.status === "WATCHLIST";
  const currentRating = myStatus?.rating ?? null;
  const genres = resolveItemGenres(entry.mediaType, entry.genreIds).slice(0, 3);

  const requireLogin = () => {
    if (session?.user) return true;
    setInlineNotice({
      type: "login",
      text: "Logge dich kurz ein, um Watchlist und Bewertungen zu speichern.",
    });
    return false;
  };

  const applyDoorStatus = async (
    status: "WATCHED" | "WATCHLIST" | "NONE",
    rating: number | null | undefined,
    successText: string,
    errorText: string
  ) => {
    if (!requireLogin()) return;
    const ok = await updateMediaStatus({
      tmdbId: entry.tmdbId,
      mediaType: entry.mediaType,
      title: entry.title,
      posterPath: entry.posterPath,
      releaseYear: entry.releaseYear,
      status,
      ...(rating !== undefined ? { rating } : {}),
    });
    setInlineNotice(
      ok ? { type: "success", text: successText } : { type: "error", text: errorText }
    );
  };

  const handleRate = (score: number) =>
    applyDoorStatus(
      "WATCHED",
      score,
      `Mit ${score}/10 ★ als gesehen gespeichert!`,
      "Speichern fehlgeschlagen. Bitte prüfe deine Anmeldung."
    );

  const handleToggleWatched = () => {
    const nextWatched = !isWatched;
    return applyDoorStatus(
      nextWatched ? "WATCHED" : "NONE",
      nextWatched ? currentRating : null,
      nextWatched ? "Als gesehen markiert!" : "Von ‚Gesehen‘ entfernt.",
      "Status konnte nicht gespeichert werden."
    );
  };

  const handleToggleWatchlist = () => {
    const nextWatchlist = !isWatchlist;
    return applyDoorStatus(
      nextWatchlist ? "WATCHLIST" : "NONE",
      undefined,
      nextWatchlist ? "Zur Watchlist hinzugefügt!" : "Von Watchlist entfernt.",
      "Watchlist konnte nicht aktualisiert werden."
    );
  };

  const handleOpenDetails = () => {
    const item = toMediaItem(entry);
    onClose();
    openMediaModal(item);
  };

  const typeLabel =
    entry.kind === "series"
      ? "Serien-Special"
      : entry.kind === "special"
      ? "Special"
      : "Weihnachtsfilm";

  return (
    <BottomSheetDialog
      isOpen={true}
      onClose={onClose}
      ariaLabelledBy="advent-door-modal-title"
      maxWidthClass="max-w-md"
      panelClassName="bg-card christmas-card-frame max-h-[92dvh] text-foreground relative"
    >
      {/* Full 4-Sided Glowing Fairy-Light Perimeter around the Christmas Modal Frame */}
      <FairyLightsPerimeterFrame />

      {/* Subtle festive pine & holly corner accents */}
      <HollyCornerAccent />
      <HollyCornerAccent flip />

      <div className="overflow-y-auto overscroll-contain pb-[calc(1rem+env(safe-area-inset-bottom))] sm:pb-0">
        {/* Poster Card Header — identical Quick-Rate style on Mobile & Desktop */}
        <div className="relative aspect-[2/3] max-h-[42dvh] w-full bg-black group overflow-hidden">
          {entry.posterPath ? (
            <Image
              src={`https://image.tmdb.org/t/p/w780${entry.posterPath}`}
              alt={entry.title}
              fill
              priority
              sizes="(max-width: 640px) 100vw, 448px"
              className="object-cover group-hover:scale-[1.02] transition-transform duration-300"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-muted-foreground">
              {entry.mediaType === "tv" ? <Tv className="w-12 h-12" /> : <Film className="w-12 h-12" />}
            </div>
          )}

          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/95 via-black/45 to-black/40" />

          <button
            type="button"
            onClick={handleOpenDetails}
            aria-label={`Details zu ${entry.title} öffnen`}
            className="absolute inset-0 z-10 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
          />

          {/* Top Bar: Day Pill + Close Button */}
          <div className="absolute top-4 inset-x-3 flex items-center justify-between gap-2 z-40">
            <div className="pointer-events-none flex flex-wrap items-center gap-1.5 pl-4">
              <span className="px-2.5 py-1 rounded-xl bg-rose-700/95 text-amber-100 border border-amber-300/55 text-[11px] font-black uppercase tracking-wider shadow-md tabular-nums">
                Türchen {entry.day} · {entry.day}. Dez
              </span>
              <span
                className={`px-2.5 py-1 rounded-xl text-[11px] font-extrabold uppercase tracking-wider backdrop-blur-md border tabular-nums ${
                  entry.mediaType === "tv"
                    ? "bg-black/75 text-cyan-300 border-cyan-400/40"
                    : "bg-black/75 text-amber-300 border-amber-400/40"
                }`}
              >
                {typeLabel} · {entry.releaseYear}
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Türchen schließen"
              className="min-w-[44px] min-h-[44px] sm:min-w-9 sm:min-h-9 flex items-center justify-center rounded-xl bg-black/75 hover:bg-black text-white border border-white/20 backdrop-blur-md transition cursor-pointer flex-shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Bottom Poster Overlay: Genres, Rating, Title, Overview */}
          <div className="pointer-events-none absolute bottom-3 inset-x-4 space-y-1.5 z-20">
            <div className="flex flex-wrap items-center gap-1.5">
              {genres.map((g) => (
                <span
                  key={g.id}
                  className="px-2 py-0.5 rounded-lg bg-black/70 border border-white/15 text-[10px] font-semibold text-slate-200"
                >
                  {g.emoji} {g.name}
                </span>
              ))}
              {entry.voteAverage > 0 && (
                <span className="px-2 py-0.5 rounded-lg bg-black/70 border border-amber-400/40 text-[10px] font-bold text-amber-300 tabular-nums">
                  TMDB {entry.voteAverage.toFixed(1).replace(".", ",")} ★
                </span>
              )}
              {entry.runtime ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-black/70 border border-white/15 text-[10px] font-semibold text-slate-200 tabular-nums">
                  <Clock className="w-2.5 h-2.5" aria-hidden="true" />
                  {entry.runtime} Min.
                </span>
              ) : null}
            </div>

            <h1
              id="advent-door-modal-title"
              className="text-xl sm:text-2xl font-black text-white leading-tight drop-shadow"
            >
              {entry.title}
            </h1>
            {entry.overview && (
              <p className="text-xs text-slate-200 line-clamp-2 leading-relaxed">
                {entry.overview}
              </p>
            )}
          </div>
        </div>

        {/* Playful Easter-Egg Ornament Bar (e.g. Blue French Horn, Nakatomi Plaza, Central Perk) */}
        <div className="px-5 py-2.5 bg-gradient-to-r from-amber-500/10 via-rose-500/10 to-emerald-500/10 border-b border-border/80 flex items-center gap-3">
          <span className="w-10 h-10 flex items-center justify-center flex-shrink-0 -rotate-6">
            <AdventMotifSvg motifKey={entry.motifKey} className="w-9 h-9 advent-prop-3d" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              Weihnachts-Easter-Egg
            </p>
            <p className="text-xs font-extrabold text-foreground truncate">
              {entry.motifLabel}
            </p>
          </div>
        </div>

        {/* Curated Christmas Episodes / Special Details */}
        {(entry.specialDetails || (entry.episodes && entry.episodes.length > 0)) && (
          <div className="px-5 pt-3 pb-1 bg-card border-b border-border/70">
            {entry.specialDetails && (
              <div className="mb-2.5 flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-600/25 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                <Sparkles className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
                <span>{entry.specialDetails}</span>
              </div>
            )}

            {entry.episodes && entry.episodes.length > 0 && (
              <div className="mb-2.5 space-y-1.5">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-primary-text flex items-center gap-1.5">
                  <Tv className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Empfohlene Weihnachtsfolgen ({entry.episodes.length})</span>
                </p>
                <ul className="max-h-36 overflow-y-auto space-y-1 pr-1">
                  {entry.episodes.map((ep) => (
                    <li
                      key={ep.code}
                      className="flex items-start gap-2 px-2.5 py-1.5 rounded-xl bg-muted/70 border border-border text-xs"
                    >
                      <span className="px-1.5 py-0.5 rounded-md bg-primary-soft text-primary-text font-mono font-bold text-[10px] flex-shrink-0 tabular-nums">
                        {ep.code}
                      </span>
                      <span className="text-foreground/90 leading-snug">{ep.title}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* Quick-Rate & Status Controls */}
        <div className="px-5 pt-4 pb-7 space-y-3 bg-card">
          {/* Inline feedback inside modal so it is never obscured behind the <dialog> top-layer */}
          {inlineNotice && (
            <div
              role="status"
              className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs font-semibold ${
                inlineNotice.type === "login"
                  ? "bg-amber-500/12 border-amber-500/35 text-amber-800 dark:text-amber-200"
                  : inlineNotice.type === "error"
                  ? "bg-rose-500/12 border-rose-500/35 text-rose-800 dark:text-rose-200"
                  : "bg-emerald-500/12 border-emerald-500/35 text-emerald-800 dark:text-emerald-200"
              }`}
            >
              <span>{inlineNotice.text}</span>
              {inlineNotice.type === "login" && (
                <Link
                  href="/login"
                  onClick={onClose}
                  className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1 px-2.5 sm:py-1 rounded-lg bg-primary hover:bg-primary-hover text-primary-foreground font-bold text-[11px] flex-shrink-0"
                >
                  <LogIn className="w-3 h-3" aria-hidden="true" />
                  <span>Einloggen</span>
                </Link>
              )}
            </div>
          )}

          {!session?.user && !inlineNotice && (
            <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-muted/70 border border-border text-[11px] text-muted-foreground">
              <span>Für Watchlist &amp; Bewertung bitte kurz anmelden.</span>
              <Link
                href="/login"
                onClick={onClose}
                className="min-h-[44px] sm:min-h-0 inline-flex items-center px-2.5 font-bold text-primary-text hover:underline flex-shrink-0"
              >
                Einloggen →
              </Link>
            </div>
          )}

          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="font-bold text-primary-text flex items-center gap-1">
              <Star className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
              <span>Gesehen? Direkt bewerten (1–10 ★):</span>
            </span>
            {isWatched && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 font-bold tabular-nums">
                <Check className="w-3 h-3" aria-hidden="true" />
                {currentRating ? `Gesehen (${currentRating}/10)` : "Gesehen"}
              </span>
            )}
            {!isWatched && isWatchlist && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-500/30 font-bold">
                <Bookmark className="w-3 h-3 fill-current" aria-hidden="true" />
                Auf Watchlist
              </span>
            )}
          </div>

          <div className="grid grid-cols-5 gap-1.5">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((score) => {
              const activeScore = isWatched && currentRating === score;
              return (
                <button
                  key={score}
                  type="button"
                  onClick={() => handleRate(score)}
                  className={`min-h-[44px] py-2 rounded-xl font-black text-xs border transition active:scale-95 cursor-pointer flex items-center justify-center gap-0.5 tabular-nums ${
                    activeScore
                      ? "bg-primary text-primary-foreground border-primary ring-2 ring-primary/40"
                      : score >= 9
                      ? "bg-emerald-500/12 hover:bg-emerald-500 hover:text-slate-950 text-emerald-700 dark:text-emerald-300 border-emerald-500/35"
                      : score >= 7
                      ? "bg-primary-soft hover:bg-primary hover:text-primary-foreground text-primary-text border-primary/35"
                      : "bg-muted hover:bg-secondary text-foreground border-border hover:border-border-strong"
                  }`}
                >
                  <span>{score}</span>
                  <Star className="w-3 h-3 fill-current" aria-hidden="true" />
                </button>
              );
            })}
          </div>

          {/* 3-Button Action Row: Gesehen | Details & Stream | Watchlist */}
          <div className="grid grid-cols-3 gap-2 pt-1">
            <button
              type="button"
              onClick={handleToggleWatched}
              aria-pressed={isWatched}
              className={`min-h-[44px] flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl border text-xs font-bold transition cursor-pointer ${
                isWatched
                  ? "bg-emerald-500 text-slate-950 border-emerald-400 shadow-xs"
                  : "bg-muted hover:bg-emerald-500/15 text-foreground hover:text-emerald-700 dark:hover:text-emerald-300 border-border hover:border-emerald-500/40"
              }`}
            >
              <Check className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
              <span className="truncate">{isWatched ? "Gesehen" : "Als gesehen"}</span>
            </button>

            <button
              type="button"
              onClick={handleOpenDetails}
              className="min-h-[44px] flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl bg-muted hover:bg-secondary text-foreground border border-border hover:border-border-strong text-xs font-bold transition cursor-pointer"
            >
              <Info className="w-4 h-4 text-primary-text flex-shrink-0" aria-hidden="true" />
              <span className="truncate">Details</span>
            </button>

            <button
              type="button"
              onClick={handleToggleWatchlist}
              aria-pressed={isWatchlist}
              className={`min-h-[44px] flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl border text-xs font-bold transition cursor-pointer ${
                isWatchlist
                  ? "bg-sky-500 text-slate-950 border-sky-400 shadow-xs"
                  : "bg-muted hover:bg-sky-500/15 text-foreground hover:text-sky-700 dark:hover:text-sky-300 border-border hover:border-sky-500/40"
              }`}
            >
              <Bookmark
                className={`w-4 h-4 flex-shrink-0 ${isWatchlist ? "fill-current" : ""}`}
                aria-hidden="true"
              />
              <span className="truncate">Watchlist</span>
            </button>
          </div>
        </div>
      </div>
    </BottomSheetDialog>
  );
}
