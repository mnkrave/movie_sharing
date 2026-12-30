"use client";

import React, { useState, useMemo, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { MediaItem, OFFICIAL_MOVIE_GENRES, resolveItemGenres } from "@/lib/tmdb";
import { useMedia } from "@/components/MediaContext";
import { StreamingHistoryImporter } from "@/components/StreamingHistoryImporter";
import {
  Zap,
  Star,
  Film,
  Tv,
  X,
  Plus,
  Info,
  RotateCcw,
  LayoutGrid,
  Layers,
  Check,
  Search,
  Trophy,
} from "lucide-react";

const GOAL_COUNT = 250;
const SKIPPED_STORAGE_KEY = "cinecircle_quick_rate_skipped_v1";

interface QuickRateClientProps {
  initialItems: MediaItem[];
}

export function QuickRateClient({ initialItems }: QuickRateClientProps) {
  const { data: session } = useSession();
  const { communityData, updateMediaStatus, openMediaModal, openRatingModal, showToast } =
    useMedia();

  const [viewMode, setViewMode] = useState<"auto" | "grid" | "swipe">("auto");
  const [mediaFilter, setMediaFilter] = useState<"ALL" | "movie" | "tv">("ALL");
  const [selectedGenre, setSelectedGenre] = useState<number | "ALL">("ALL");
  const [selectedDecade, setSelectedDecade] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [skippedKeys, setSkippedKeys] = useState<string[]>([]);
  const [lastAction, setLastAction] = useState<{
    key: string;
    type: "skip" | "rate" | "watchlist";
    item: MediaItem;
  } | null>(null);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const [touchStartY, setTouchStartY] = useState<number | null>(null);
  const [touchAxis, setTouchAxis] = useState<"x" | "y" | null>(null);
  const [touchDeltaX, setTouchDeltaX] = useState<number>(0);
  const [visibleGridCount, setVisibleGridCount] = useState(24);

  const myUserId = (session?.user as any)?.id || "user_lukas";
  const myName = session?.user?.name?.toLowerCase();
  const myEmail = session?.user?.email?.toLowerCase();

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SKIPPED_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setSkippedKeys(parsed);
      }
    } catch {}
  }, []);

  const saveSkippedKeys = (next: string[]) => {
    setSkippedKeys(next);
    try {
      localStorage.setItem(SKIPPED_STORAGE_KEY, JSON.stringify(next));
    } catch {}
  };

  // All user statuses (WATCHED + WATCHLIST)
  const myStatuses = useMemo(() => {
    return communityData.mediaStatuses.filter(
      (m) =>
        m.userId === myUserId ||
        (myName && m.userName?.toLowerCase() === myName) ||
        (myEmail && (m as any).userEmail?.toLowerCase() === myEmail)
    );
  }, [communityData.mediaStatuses, myUserId, myName, myEmail]);

  const watchedCount = useMemo(
    () => myStatuses.filter((m) => m.status === "WATCHED").length,
    [myStatuses]
  );

  const existingStatusKeySet = useMemo(() => {
    const set = new Set<string>();
    myStatuses.forEach((m) => set.add(`${m.mediaType}_${m.tmdbId}`));
    return set;
  }, [myStatuses]);

  const skippedKeySet = useMemo(() => new Set(skippedKeys), [skippedKeys]);

  // Remaining unrated & unskipped items matching current filters
  const candidateItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return initialItems.filter((item) => {
      const key = `${item.mediaType}_${item.id}`;
      if (existingStatusKeySet.has(key)) return false;
      if (skippedKeySet.has(key)) return false;

      if (mediaFilter !== "ALL" && item.mediaType !== mediaFilter) return false;

      if (selectedGenre !== "ALL") {
        if (!item.genreIds || !item.genreIds.includes(selectedGenre)) return false;
      }

      if (selectedDecade !== "ALL" && item.releaseYear) {
        const y = parseInt(item.releaseYear, 10);
        if (selectedDecade === "2020s" && y < 2020) return false;
        if (selectedDecade === "2010s" && (y < 2010 || y >= 2020)) return false;
        if (selectedDecade === "2000s" && (y < 2000 || y >= 2010)) return false;
        if (selectedDecade === "1990s" && (y < 1990 || y >= 2000)) return false;
        if (selectedDecade === "classic" && y >= 1990) return false;
      }

      if (q) {
        const matchTitle = item.title.toLowerCase().includes(q);
        const matchOrig = item.originalTitle?.toLowerCase().includes(q);
        if (!matchTitle && !matchOrig) return false;
      }

      return true;
    });
  }, [
    initialItems,
    existingStatusKeySet,
    skippedKeySet,
    mediaFilter,
    selectedGenre,
    selectedDecade,
    searchQuery,
  ]);

  const requireLogin = (): boolean => {
    if (!session) {
      showToast("Bitte logge dich ein, um deine Bewertungen zu speichern!", {
        type: "info",
        actionLabel: "Einloggen",
        actionHref: "/login",
      });
      return false;
    }
    return true;
  };

  const handleInstantRate = (item: MediaItem, rating: number) => {
    if (!requireLogin()) return;
    const key = `${item.mediaType}_${item.id}`;
    setLastAction({ key, type: "rate", item });
    updateMediaStatus({
      tmdbId: item.id,
      mediaType: item.mediaType,
      title: item.title,
      posterPath: item.posterPath,
      releaseYear: item.releaseYear,
      status: "WATCHED",
      rating,
    });
  };

  const handleInstantWatchlist = (item: MediaItem) => {
    if (!requireLogin()) return;
    const key = `${item.mediaType}_${item.id}`;
    setLastAction({ key, type: "watchlist", item });
    updateMediaStatus({
      tmdbId: item.id,
      mediaType: item.mediaType,
      title: item.title,
      posterPath: item.posterPath,
      releaseYear: item.releaseYear,
      status: "WATCHLIST",
    });
  };

  const handleSkipItem = (item: MediaItem) => {
    const key = `${item.mediaType}_${item.id}`;
    setLastAction({ key, type: "skip", item });
    if (!skippedKeySet.has(key)) {
      saveSkippedKeys([...skippedKeys, key]);
    }
  };

  const handleUndo = () => {
    if (!lastAction) return;
    if (lastAction.type === "skip") {
      saveSkippedKeys(skippedKeys.filter((k) => k !== lastAction.key));
    } else {
      updateMediaStatus({
        tmdbId: lastAction.item.id,
        mediaType: lastAction.item.mediaType,
        title: lastAction.item.title,
        posterPath: lastAction.item.posterPath,
        releaseYear: lastAction.item.releaseYear,
        status: "NONE",
      });
    }
    setLastAction(null);
  };

  const handleOpenDetails = (item: MediaItem) => {
    openMediaModal({
      id: item.id,
      mediaType: item.mediaType,
      title: item.title,
      posterPath: item.posterPath,
      genreIds: item.genreIds,
    });
  };

  const progressPct = Math.min(100, Math.round((watchedCount / GOAL_COUNT) * 100));
  const currentSwipeItem = candidateItems[0] || null;
  const nextSwipePreview = candidateItems[1] || null;

  // Touch handlers for Mobile Swipe Card (Swipe Left = Not watched / Skip, Swipe Right = Watchlist)
  const onTouchStart = (e: React.TouchEvent) => {
    setTouchStartX(e.touches[0].clientX);
    setTouchStartY(e.touches[0].clientY);
    setTouchAxis(null);
    setTouchDeltaX(0);
  };

  const onTouchMove = (e: React.TouchEvent) => {
    if (touchStartX === null || touchStartY === null) return;
    const dx = e.touches[0].clientX - touchStartX;
    const dy = e.touches[0].clientY - touchStartY;
    let axis = touchAxis;
    if (axis === null && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) {
      axis = Math.abs(dx) > Math.abs(dy) * 1.2 ? "x" : "y";
      setTouchAxis(axis);
    }
    if (axis === "x") {
      setTouchDeltaX(dx);
    }
  };

  const onTouchEnd = () => {
    if (touchStartX === null || !currentSwipeItem) return;
    if (touchAxis === "x") {
      if (touchDeltaX < -95) {
        handleSkipItem(currentSwipeItem);
      } else if (touchDeltaX > 110) {
        handleInstantWatchlist(currentSwipeItem);
      }
    }
    setTouchStartX(null);
    setTouchStartY(null);
    setTouchAxis(null);
    setTouchDeltaX(0);
  };

  return (
    <div className="space-y-6 pb-8 md:pb-20">
      {/* Header & 250 Goal Progress Card */}
      <div className="p-5 sm:p-7 rounded-3xl bg-card border border-border shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-soft text-primary-text text-xs font-bold border border-primary/25">
              <Zap className="w-3.5 h-3.5 text-primary-text fill-current" />
              <span>Speed-Bewerten &amp; Geschmacks-Boost</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-black text-foreground tracking-tight">
              Bewerte die bekanntesten Filme &amp; Serien in Sekunden
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground max-w-2xl">
              Klicke direkt auf <strong className="text-primary-text">1–10 ★</strong>, wenn du einen
              Titel gesehen hast, wische nach links (bzw. klicke auf{" "}
              <strong className="text-foreground">Nicht gesehen</strong>) zum Überspringen oder tippe
              auf das Poster für <strong className="text-foreground">Details, Trailer &amp; Empfehlen</strong>.
            </p>
          </div>

          {/* 250 Club Progress Box */}
          <div className="p-4 rounded-2xl bg-secondary border border-border w-full sm:w-auto sm:min-w-[300px] space-y-2.5 self-start lg:self-center">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-foreground flex items-center gap-1.5">
                <Trophy className="w-4 h-4 text-primary-text" />
                <span>Dein 250-Club Fortschritt</span>
              </span>
              <span className="font-black text-primary-text font-mono tabular-nums text-sm">
                {watchedCount} / {GOAL_COUNT}
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-muted overflow-hidden border border-border p-0.5">
              <div
                className="h-full rounded-full bg-primary transition-all duration-500"
                style={{ width: `${Math.max(progressPct, 4)}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-muted-foreground tabular-nums">
              <span>
                {watchedCount >= GOAL_COUNT
                  ? "250er-Ziel erreicht — dein Profil ist vollständig kalibriert."
                  : `Noch ${GOAL_COUNT - watchedCount} Titel bis zum vollen KI-Profil`}
              </span>
              <Link
                href="/profile?tab=hall-of-fame"
                className="text-primary-text hover:underline font-bold ml-2 flex-shrink-0"
              >
                Hall of Fame
              </Link>
            </div>
          </div>
        </div>

        {/* Filter Bar + View Mode Switch + Undo */}
        <div className="pt-3 border-t border-border flex flex-wrap items-center justify-between gap-3">
          {/* Media Type Filter */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-muted border border-border">
            {[
              { key: "ALL", label: "Alle Klassiker", icon: Trophy },
              { key: "movie", label: "Filme", icon: Film },
              { key: "tv", label: "Serien", icon: Tv },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setMediaFilter(tab.key as any)}
                  className={`flex items-center gap-1.5 min-h-[44px] md:min-h-0 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    mediaFilter === tab.key
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Search & Decade Filter */}
          <div className="flex flex-col sm:flex-row flex-1 items-stretch sm:items-center gap-2 w-full sm:w-auto sm:min-w-[220px] max-w-md">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                enterKeyHint="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Titel in der Liste filtern..."
                className="w-full min-h-[44px] md:min-h-0 bg-input border border-border focus:border-primary/60 rounded-xl pl-8 pr-9 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Suche leeren"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] md:min-w-0 md:min-h-0 flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <select
              value={selectedDecade}
              onChange={(e) => setSelectedDecade(e.target.value)}
              aria-label="Jahrzehnt filtern"
              className="min-h-[44px] md:min-h-0 bg-input border border-border focus:border-primary/60 rounded-xl px-2.5 py-1.5 text-xs text-foreground focus:outline-none cursor-pointer tabular-nums"
            >
              <option value="ALL">Alle Jahrzehnte</option>
              <option value="2020s">2020er</option>
              <option value="2010s">2010er</option>
              <option value="2000s">2000er</option>
              <option value="1990s">1990er</option>
              <option value="classic">Klassiker (&lt;1990)</option>
            </select>
          </div>

          {/* Right actions: Undo + Skipped reset + Swipe/Grid toggle */}
          <div className="flex flex-wrap items-center gap-2">
            {lastAction && (
              <button
                type="button"
                onClick={handleUndo}
                className="flex items-center gap-1.5 min-h-[44px] md:min-h-0 px-3 py-1.5 rounded-xl bg-secondary hover:bg-muted text-primary-text text-xs font-bold border border-primary/30 transition cursor-pointer"
                title={`Letzte Aktion für "${lastAction.item.title}" rückgängig machen`}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Rückgängig</span>
              </button>
            )}

            {skippedKeys.length > 0 && (
              <button
                type="button"
                onClick={() => saveSkippedKeys([])}
                className="min-h-[44px] md:min-h-0 px-2.5 py-1.5 rounded-xl bg-secondary border border-border hover:border-border-strong text-muted-foreground hover:text-foreground text-[11px] font-semibold transition cursor-pointer tabular-nums"
              >
                {skippedKeys.length} Übersprungene einblenden
              </button>
            )}

            {/* Mode Switcher (Auto = Swipe on Mobile / Grid on Desktop) */}
            <div className="flex items-center gap-1 p-1 rounded-xl bg-muted border border-border">
              <button
                type="button"
                onClick={() => setViewMode("swipe")}
                className={`flex items-center gap-1 min-h-[44px] md:min-h-0 px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                  viewMode === "swipe"
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
                title="Karten-Swipe-Modus (Ideal fürs Handy)"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Swipe</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={`flex items-center gap-1 min-h-[44px] md:min-h-0 px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                  viewMode === "grid"
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
                title="Grid-Ansicht (Ideal für PC/Desktop)"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Grid</span>
              </button>
            </div>
          </div>
        </div>

        {/* Genre Quick Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none scroll-fade-x pt-1">
          <button
            type="button"
            onClick={() => setSelectedGenre("ALL")}
            className={`min-h-[44px] md:min-h-0 px-3 py-1 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer tabular-nums ${
              selectedGenre === "ALL"
                ? "bg-primary text-primary-foreground shadow-sm"
                : "bg-muted border border-border text-muted-foreground hover:text-foreground"
            }`}
          >
            Alle Genres ({candidateItems.length})
          </button>
          {OFFICIAL_MOVIE_GENRES.slice(0, 12).map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setSelectedGenre((prev) => (prev === g.id ? "ALL" : g.id))}
              className={`min-h-[44px] md:min-h-0 px-2.5 py-1 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                selectedGenre === g.id
                  ? "bg-primary-soft text-primary-text border border-primary/40 font-bold"
                  : "bg-muted/70 border border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>
      </div>

      {/* Netflix / IMDb / Letterboxd 1-Click CSV Importer */}
      <StreamingHistoryImporter />

      {candidateItems.length === 0 ? (
        <div className="p-12 rounded-3xl bg-card border border-border text-center space-y-4 shadow-sm">
          <Trophy className="w-10 h-10 text-primary-text mx-auto" aria-hidden="true" />
          <h2 className="text-xl font-black text-foreground">
            Keine unbewerteten Titel für diesen Filter übrig!
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto">
            Du hast bereits alle geladenen Klassiker in dieser Ansicht bewertet oder übersprungen.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {skippedKeys.length > 0 && (
              <button
                type="button"
                onClick={() => saveSkippedKeys([])}
                className="min-h-[44px] md:min-h-0 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground font-bold text-xs transition cursor-pointer tabular-nums"
              >
                Übersprungene Titel zurückholen ({skippedKeys.length})
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setMediaFilter("ALL");
                setSelectedGenre("ALL");
                setSelectedDecade("ALL");
                setSearchQuery("");
              }}
              className="min-h-[44px] md:min-h-0 px-4 py-2 rounded-xl bg-secondary hover:bg-muted text-foreground border border-border font-bold text-xs transition cursor-pointer"
            >
              Filter zurücksetzen
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* 1. MOBILE / SWIPE DECK VIEW (Default on mobile, or when viewMode === "swipe") */}
          <div
            className={`${
              viewMode === "swipe"
                ? "block"
                : viewMode === "grid"
                ? "hidden"
                : "block md:hidden"
            }`}
          >
            {currentSwipeItem && (
              <div className="max-w-md mx-auto space-y-4">
                <div className="relative">
                  {/* Background next card preview */}
                  {nextSwipePreview && (
                    <div className="absolute inset-x-4 -bottom-3 h-full rounded-3xl bg-card border border-border scale-[0.96] opacity-60 pointer-events-none" />
                  )}

                  {/* Active Swipe Card */}
                  <div
                    onTouchStart={onTouchStart}
                    onTouchMove={onTouchMove}
                    onTouchEnd={onTouchEnd}
                    onTouchCancel={onTouchEnd}
                    style={{
                      transform:
                        touchDeltaX !== 0
                          ? `translateX(${touchDeltaX}px) rotate(${touchDeltaX * 0.03}deg)`
                          : undefined,
                    }}
                    className={`relative rounded-3xl bg-card border border-border shadow-lg overflow-hidden touch-pan-y select-none ${
                      touchAxis === "x" ? "transition-none" : "transition-transform duration-200"
                    }`}
                  >
                    {/* Swipe direction hint badges */}
                    {touchDeltaX < -45 && (
                      <div className="absolute top-5 right-5 z-30 px-3 py-1.5 rounded-xl bg-rose-600/95 text-white font-black text-xs uppercase tracking-wider shadow-md">
                        ✕ Nicht gesehen
                      </div>
                    )}
                    {touchDeltaX > 45 && (
                      <div className="absolute top-5 left-5 z-30 px-3 py-1.5 rounded-xl bg-sky-500/95 text-slate-950 font-black text-xs uppercase tracking-wider shadow-md">
                        + Watchlist
                      </div>
                    )}

                    {/* Poster Area - Tap opens full MediaModal (Details, Trailer, Recommend) */}
                    <button
                      type="button"
                      onClick={() => handleOpenDetails(currentSwipeItem)}
                      aria-label={`Details für ${currentSwipeItem.title} öffnen`}
                      className="block relative aspect-[2/3] max-h-[52dvh] w-full bg-black cursor-pointer group mx-auto text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset"
                    >
                      {currentSwipeItem.posterPath && (
                        <Image
                          src={`https://image.tmdb.org/t/p/w780${currentSwipeItem.posterPath}`}
                          alt={currentSwipeItem.title}
                          fill
                          priority
                          sizes="(max-width: 768px) 95vw, 420px"
                          className="object-cover"
                        />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/45 to-transparent" />

                      {/* Top Badges */}
                      <div className="absolute top-3 inset-x-3 flex items-center justify-between gap-2">
                        <span
                          className={`px-2.5 py-1 rounded-xl text-[11px] font-extrabold uppercase tracking-wider backdrop-blur-md border tabular-nums ${
                            currentSwipeItem.mediaType === "tv"
                              ? "bg-black/75 text-cyan-300 border-cyan-400/40"
                              : "bg-black/75 text-amber-300 border-amber-400/40"
                          }`}
                        >
                          {currentSwipeItem.mediaType === "tv" ? "Serie" : "Film"} ·{" "}
                          {currentSwipeItem.releaseYear}
                        </span>

                        <span className="flex items-center gap-1.5 min-h-[44px] md:min-h-0 px-3 py-1.5 rounded-xl bg-black/75 group-hover:bg-black text-white text-xs font-bold border border-white/15 backdrop-blur-md transition">
                          <Info className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                          <span className="sm:hidden">Details</span>
                          <span className="hidden sm:inline">Details / Trailer / Empfehlen</span>
                        </span>
                      </div>

                      {/* Title & Genres Overlay at bottom of poster */}
                      <div className="absolute bottom-3 inset-x-4 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {resolveItemGenres(
                            currentSwipeItem.mediaType,
                            currentSwipeItem.genreIds
                          )
                            .slice(0, 3)
                            .map((g) => (
                              <span
                                key={g.id}
                                className="px-2 py-0.5 rounded-lg bg-black/70 border border-white/15 text-[10px] font-semibold text-slate-200"
                              >
                                {g.emoji} {g.name}
                              </span>
                            ))}
                          {currentSwipeItem.voteAverage > 0 && (
                            <span className="px-2 py-0.5 rounded-lg bg-black/70 border border-amber-400/40 text-[10px] font-bold text-amber-300 tabular-nums">
                              TMDB {currentSwipeItem.voteAverage} ★
                            </span>
                          )}
                        </div>
                        <h2 className="text-xl sm:text-2xl font-black text-white leading-tight drop-shadow">
                          {currentSwipeItem.title}
                        </h2>
                        {currentSwipeItem.overview && (
                          <p className="text-xs text-white/85 line-clamp-2 leading-relaxed">
                            {currentSwipeItem.overview}
                          </p>
                        )}
                      </div>
                    </button>

                    {/* 1-10 Instant Star Tap Grid */}
                    <div className="p-4 space-y-3 bg-card">
                      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                        <span className="font-bold text-primary-text flex items-center gap-1">
                          <Star className="w-3.5 h-3.5 fill-current" />
                          <span>Gesehen? Tippe direkt auf deine Note (1–10 ★):</span>
                        </span>
                        {currentSwipeItem.mediaType === "tv" && (
                          <button
                            type="button"
                            onClick={() =>
                              openRatingModal({
                                tmdbId: currentSwipeItem.id,
                                mediaType: "tv",
                                title: currentSwipeItem.title,
                                posterPath: currentSwipeItem.posterPath,
                                releaseYear: currentSwipeItem.releaseYear,
                              })
                            }
                            className="min-h-[44px] md:min-h-0 inline-flex items-center px-1 text-cyan-700 dark:text-cyan-400 hover:underline font-semibold cursor-pointer"
                          >
                            Staffeln wählen
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-5 gap-1.5">
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((score) => (
                          <button
                            key={score}
                            type="button"
                            onClick={() => handleInstantRate(currentSwipeItem, score)}
                            className={`min-h-[44px] py-2.5 rounded-xl font-black text-xs border transition active:scale-95 cursor-pointer flex items-center justify-center gap-0.5 tabular-nums ${
                              score >= 9
                                ? "bg-emerald-500/12 hover:bg-emerald-500 hover:text-slate-950 text-emerald-700 dark:text-emerald-300 border-emerald-500/35"
                                : score >= 7
                                ? "bg-primary-soft hover:bg-primary hover:text-primary-foreground text-primary-text border-primary/35"
                                : "bg-muted hover:bg-secondary text-foreground border-border hover:border-border-strong"
                            }`}
                          >
                            <span>{score}</span>
                            <Star className="w-3 h-3 fill-current" />
                          </button>
                        ))}
                      </div>

                      {/* Bottom Action Row: Skip (Swipe Left), Details, Watchlist (Swipe Right) */}
                      <div className="grid grid-cols-3 gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => handleSkipItem(currentSwipeItem)}
                          className="min-h-[44px] flex items-center justify-center gap-1.5 py-2.5 px-2 sm:px-3 rounded-xl bg-muted hover:bg-rose-500/15 text-foreground hover:text-rose-700 dark:hover:text-rose-300 border border-border hover:border-rose-500/40 text-xs font-bold transition cursor-pointer"
                        >
                          <X className="w-4 h-4 text-rose-600 dark:text-rose-400 flex-shrink-0" />
                          <span className="truncate sm:hidden">Überspr.</span>
                          <span className="hidden sm:inline">Nicht gesehen</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleOpenDetails(currentSwipeItem)}
                          className="min-h-[44px] flex items-center justify-center gap-1.5 py-2.5 px-2 sm:px-3 rounded-xl bg-muted hover:bg-secondary text-foreground border border-border hover:border-border-strong text-xs font-bold transition cursor-pointer"
                        >
                          <Info className="w-4 h-4 text-primary-text flex-shrink-0" />
                          <span className="truncate sm:hidden">Details</span>
                          <span className="hidden sm:inline">Details &amp; Trailer</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleInstantWatchlist(currentSwipeItem)}
                          className="min-h-[44px] flex items-center justify-center gap-1.5 py-2.5 px-2 sm:px-3 rounded-xl bg-muted hover:bg-sky-500/15 text-foreground hover:text-sky-700 dark:hover:text-sky-300 border border-border hover:border-sky-500/40 text-xs font-bold transition cursor-pointer"
                        >
                          <Plus className="w-4 h-4 text-sky-600 dark:text-sky-400 flex-shrink-0" />
                          <span className="truncate">Watchlist</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                <p className="text-center text-[11px] text-muted-foreground">
                  Tipp: Auf dem Handy kannst du die Karte auch einfach{" "}
                  <strong className="text-foreground">nach links wischen</strong> (Nicht gesehen)
                  oder <strong className="text-foreground">nach rechts wischen</strong> (+ Watchlist).
                </p>
              </div>
            )}
          </div>

          {/* 2. DESKTOP / SPEED-GRID VIEW (Default on md+, or when viewMode === "grid") */}
          <div
            className={`${
              viewMode === "grid"
                ? "block"
                : viewMode === "swipe"
                ? "hidden"
                : "hidden md:block"
            } space-y-6`}
          >
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {candidateItems.slice(0, visibleGridCount).map((item) => {
                const genres = resolveItemGenres(item.mediaType, item.genreIds).slice(0, 2);
                return (
                  <article
                    key={`${item.mediaType}_${item.id}`}
                    className="group relative rounded-2xl bg-card border border-border hover:border-primary/60 overflow-hidden shadow-sm transition-all duration-200 flex flex-col"
                  >
                    {/* Poster */}
                    <div className="relative aspect-[2/3] w-full bg-muted overflow-hidden">
                      <button
                        type="button"
                        onClick={() => handleOpenDetails(item)}
                        aria-label={`Details für ${item.title} öffnen`}
                        className="absolute inset-0 w-full h-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset"
                      >
                        {item.posterPath && (
                          <Image
                            src={`https://image.tmdb.org/t/p/w500${item.posterPath}`}
                            alt={item.title}
                            fill
                            sizes="(max-width: 1024px) 33vw, 18vw"
                            className="object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        )}
                      </button>

                      {/* Top row: Type badge + Skip button */}
                      <div className="absolute top-2 inset-x-2 flex items-center justify-between z-20 pointer-events-none">
                        <span
                          className={`px-2 py-0.5 rounded-lg text-[10px] font-bold backdrop-blur-md border tabular-nums ${
                            item.mediaType === "tv"
                              ? "bg-black/75 text-cyan-300 border-cyan-400/35"
                              : "bg-black/75 text-amber-300 border-amber-400/35"
                          }`}
                        >
                          {item.mediaType === "tv" ? "Serie" : "Film"} · {item.releaseYear}
                        </span>

                        <button
                          type="button"
                          onClick={() => handleSkipItem(item)}
                          title="Nicht gesehen / Ausblenden"
                          aria-label={`${item.title} ausblenden`}
                          className="pointer-events-auto min-w-[44px] min-h-[44px] md:min-w-0 md:min-h-0 flex items-center justify-center p-1.5 rounded-lg bg-black/75 hover:bg-rose-600 text-white border border-white/15 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        >
                          <X className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>

                      {/* Desktop Hover & Focus-Within Overlay: 1-10 Quick Rating + Watchlist + Details/Trailer */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/85 to-black/60 opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto focus-within:opacity-100 focus-within:pointer-events-auto transition-opacity duration-200 hidden [@media(hover:hover)]:flex flex-col justify-end p-3 z-10">
                        <div className="space-y-2">
                          <p className="text-[11px] font-bold text-amber-300 text-center">
                            Schnell bewerten (1–10 ★):
                          </p>
                          <div className="grid grid-cols-5 gap-1">
                            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((score) => (
                              <button
                                key={score}
                                type="button"
                                onClick={() => handleInstantRate(item, score)}
                                className={`py-1.5 rounded-lg font-black text-[11px] border transition cursor-pointer tabular-nums ${
                                  score >= 9
                                    ? "bg-emerald-500/25 hover:bg-emerald-400 hover:text-black text-emerald-200 border-emerald-400/40"
                                    : score >= 7
                                    ? "bg-amber-500/25 hover:bg-amber-400 hover:text-black text-amber-200 border-amber-400/40"
                                    : "bg-white/15 hover:bg-white/30 text-white border-white/20"
                                }`}
                              >
                                {score}★
                              </button>
                            ))}
                          </div>

                          <div className="grid grid-cols-2 gap-1.5 pt-1">
                            <button
                              type="button"
                              onClick={() => handleInstantWatchlist(item)}
                              className="flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-sky-500/25 hover:bg-sky-400 hover:text-black text-sky-200 border border-sky-400/40 text-[11px] font-bold transition cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                              <span>Watchlist</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenDetails(item)}
                              className="flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-white/15 hover:bg-white/25 text-white border border-white/20 text-[11px] font-bold transition cursor-pointer"
                            >
                              <Info className="w-3 h-3 text-amber-400" />
                              <span>Details</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Footer: Title + compact mobile/always-visible action bar */}
                    <div className="p-2.5 flex-1 flex flex-col justify-between gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleOpenDetails(item)}
                        className="text-left w-full cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      >
                        <h3 className="text-xs font-bold text-foreground line-clamp-1 group-hover:text-primary-text transition">
                          {item.title}
                        </h3>
                        <p className="text-[10px] text-muted-foreground line-clamp-1">
                          {genres.map((g) => g.name).join(" · ") || "Klassiker"}
                        </p>
                      </button>

                      <div className="flex items-center justify-between gap-1 pt-1 border-t border-border">
                        <button
                          type="button"
                          onClick={() =>
                            openRatingModal({
                              tmdbId: item.id,
                              mediaType: item.mediaType,
                              title: item.title,
                              posterPath: item.posterPath,
                              releaseYear: item.releaseYear,
                            })
                          }
                          className="flex-1 flex items-center justify-center gap-1 min-h-[44px] md:min-h-0 py-1 rounded-lg bg-primary-soft hover:bg-primary hover:text-primary-foreground text-primary-text text-[11px] font-bold transition cursor-pointer"
                        >
                          <Check className="w-3 h-3" />
                          <span>Bewerten</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenDetails(item)}
                          title="Details, Trailer & Empfehlen öffnen"
                          aria-label="Details, Trailer & Empfehlen öffnen"
                          className="min-h-[44px] min-w-[44px] md:min-h-0 md:min-w-0 flex items-center justify-center p-1 rounded-lg bg-muted hover:bg-secondary text-muted-foreground hover:text-foreground border border-border transition cursor-pointer"
                        >
                          <Info className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {candidateItems.length > visibleGridCount && (
              <div className="text-center pt-2">
                <button
                  type="button"
                  onClick={() => setVisibleGridCount((prev) => prev + 24)}
                  className="min-h-[44px] md:min-h-0 px-6 py-2.5 rounded-2xl bg-card hover:bg-muted text-primary-text font-bold text-xs border border-border hover:border-primary/40 transition cursor-pointer tabular-nums"
                >
                  Weitere Klassiker laden ({candidateItems.length - visibleGridCount} übrig)
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
