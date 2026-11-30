"use client";

import React, { useState, useEffect, useMemo, Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { MediaCard } from "@/components/MediaCard";
import { useCatalogDiscover, usePersonSearch } from "@/lib/useCatalogDiscover";
import {
  EXTENDED_GENRES,
  COUNTRIES,
  POPULAR_DIRECTORS,
  POPULAR_ACTORS,
  ERAS,
  RATINGS,
  SORT_OPTIONS,
  SortByOption,
} from "@/lib/search-filters";
import {
  SlidersHorizontal,
  Search,
  X,
  RotateCcw,
  Sparkles,
  Film,
  Tv,
  Loader2,
  ChevronDown,
  Filter,
  User,
  ChevronRight,
} from "lucide-react";

function ExtendedSearchContent() {
  const searchParams = useSearchParams();

  // Filter States
  const [mediaType, setMediaType] = useState<"all" | "movie" | "tv">("all");
  const [genreId, setGenreId] = useState<number | null>(null);
  const [director, setDirector] = useState("");
  const [actor, setActor] = useState("");
  const [country, setCountry] = useState("ALL");
  const [minRating, setMinRating] = useState<number>(0);
  const [era, setEra] = useState<string>("all");
  const [sortBy, setSortBy] = useState<SortByOption>("popularity.desc");
  const [query, setQuery] = useState("");
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  const actorMatches = usePersonSearch(actor, { minLength: 1, limit: 1, delayMs: 250 });
  const selectedActorPerson = actorMatches[0] ?? null;
  const matchingPersons = usePersonSearch(query, { minLength: 2, limit: 3, delayMs: 280 });

  // Initialize from URL search params if present
  useEffect(() => {
    const qParam = searchParams.get("q") || searchParams.get("query");
    if (qParam) setQuery(qParam);

    const dirParam = searchParams.get("director");
    if (dirParam) setDirector(dirParam);

    const actorParam = searchParams.get("actor");
    if (actorParam) setActor(actorParam);

    const genreParam = searchParams.get("genreId");
    if (genreParam) setGenreId(parseInt(genreParam, 10));

    const countryParam = searchParams.get("country");
    if (countryParam) setCountry(countryParam);

    const ratingParam = searchParams.get("minRating");
    if (ratingParam) setMinRating(parseFloat(ratingParam));

    const typeParam = searchParams.get("mediaType");
    if (typeParam === "movie" || typeParam === "tv") setMediaType(typeParam);
  }, [searchParams]);

  const discoverFilters = useMemo(
    () => ({ mediaType, genreId, director, actor, country, minRating, era, sortBy, query }),
    [mediaType, genreId, director, actor, country, minRating, era, sortBy, query]
  );

  const { results, loading, loadingMore, hasMore, handleLoadMore } = useCatalogDiscover({
    filters: discoverFilters,
    initialResults: [],
    initialPage: 1,
    initialHasMore: false,
    initialLoading: true,
    skipInitialFetch: false,
    useTrendingMode: false,
    debounceMs: 300,
    textDebounceMs: 300,
  });

  const advancedFilterCount =
    (genreId !== null ? 1 : 0) +
    (director.trim() ? 1 : 0) +
    (actor.trim() ? 1 : 0) +
    (country !== "ALL" ? 1 : 0) +
    (minRating > 0 ? 1 : 0) +
    (era !== "all" ? 1 : 0);

  const activeFilterCount =
    (mediaType !== "all" ? 1 : 0) +
    advancedFilterCount +
    (query.trim() ? 1 : 0);

  const resetAllFilters = () => {
    setMediaType("all");
    setGenreId(null);
    setDirector("");
    setActor("");
    setCountry("ALL");
    setMinRating(0);
    setEra("all");
    setSortBy("popularity.desc");
    setQuery("");
  };

  return (
    <div className="min-h-screen bg-background text-foreground pb-8 md:pb-20">
      {/* Top Hero Section */}
      <div className="relative border-b border-border bg-secondary/40 pt-8 sm:pt-10 pb-7 sm:pb-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-soft border border-primary/25 text-primary-text text-xs font-bold mb-3">
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>MULTIFILTER FILMDATENBANK</span>
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-foreground tracking-tight">
                Extended Search
              </h1>
              <p className="text-sm sm:text-base text-muted-foreground max-w-2xl mt-1.5">
                Filtere die gesamte Film- &amp; Seriensammlung präzise nach Regie, Cast, Herkunftsland,
                Genre, Mindestbewertung und Erscheinungsjahr.
              </p>
            </div>

            {/* Quick Stats or Reset */}
            <div className="flex items-center gap-3">
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="flex items-center gap-2 min-h-[44px] md:min-h-0 px-4 py-2 rounded-xl text-xs font-bold bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-700 dark:text-rose-300 transition cursor-pointer tabular-nums"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Alle Filter zurücksetzen ({activeFilterCount})</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Area: Controls + Results */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {/* Filter Controls Box */}
        <div className="rounded-2xl bg-card border border-border p-4 sm:p-5 shadow-sm space-y-4 sm:space-y-5">
          {/* Row 1: Format Toggle & Sort Options */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 border-b border-border pb-4">
            {/* Format Pills */}
            <div className="flex items-center gap-1.5 p-1 bg-muted rounded-xl border border-border overflow-x-auto scrollbar-none max-w-full w-full sm:w-auto">
              <button
                type="button"
                onClick={() => setMediaType("all")}
                className={`flex-1 sm:flex-initial justify-center whitespace-nowrap min-h-[44px] md:min-h-0 px-3 sm:px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  mediaType === "all"
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Alle Formate
              </button>
              <button
                type="button"
                onClick={() => setMediaType("movie")}
                className={`flex-1 sm:flex-initial justify-center whitespace-nowrap flex items-center gap-1.5 min-h-[44px] md:min-h-0 px-3 sm:px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  mediaType === "movie"
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Film className="w-3.5 h-3.5 flex-shrink-0" />
                <span>Nur Filme</span>
              </button>
              <button
                type="button"
                onClick={() => setMediaType("tv")}
                className={`flex-1 sm:flex-initial justify-center whitespace-nowrap flex items-center gap-1.5 min-h-[44px] md:min-h-0 px-3 sm:px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  mediaType === "tv"
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Tv className="w-3.5 h-3.5 flex-shrink-0" />
                <span>Nur Serien</span>
              </button>
            </div>

            {/* Sort Options */}
            <div className="flex items-center gap-1.5 p-1 bg-muted rounded-xl border border-border overflow-x-auto scrollbar-none max-w-full w-full sm:w-auto">
              <span className="text-[11px] font-semibold text-muted-foreground px-2 hidden sm:inline">
                Sortierung:
              </span>
              {SORT_OPTIONS.map((opt) => {
                const isSelected = sortBy === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setSortBy(opt.value)}
                    className={`flex-1 sm:flex-initial whitespace-nowrap min-h-[44px] md:min-h-0 px-2.5 sm:px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                      isSelected
                        ? "bg-card text-primary-text border border-border shadow-sm font-bold"
                        : "text-muted-foreground hover:text-foreground border border-transparent"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Row 2: Optional Title Search Bar */}
          <div className="relative">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              enterKeyHint="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Zusätzlicher Titel oder Stichwort (z. B. Batman, Cyberpunk, Zeitreise)..."
              className="w-full min-h-[44px] md:min-h-0 pl-10 pr-11 py-2.5 bg-input border border-border rounded-xl text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/60"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Suche leeren"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] md:min-w-0 md:min-h-0 flex items-center justify-center text-muted-foreground hover:text-foreground p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Mobile Advanced Filter Toggle + Jump to Results */}
          <div className="flex md:hidden items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => setShowMobileFilters((v) => !v)}
              aria-expanded={showMobileFilters}
              className={`flex-1 flex items-center justify-center gap-2 min-h-[44px] px-3.5 py-2.5 rounded-xl border text-xs font-bold transition cursor-pointer tabular-nums ${
                showMobileFilters || advancedFilterCount > 0
                  ? "bg-primary-soft border-primary/40 text-primary-text"
                  : "bg-muted border-border text-foreground"
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              <span>
                Erweiterte Filter{advancedFilterCount > 0 ? ` (${advancedFilterCount})` : ""}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-200 ${
                  showMobileFilters ? "rotate-180" : ""
                }`}
              />
            </button>

            <button
              type="button"
              onClick={() =>
                document.getElementById("search-results")?.scrollIntoView({ behavior: "smooth" })
              }
              className="min-h-[44px] px-3.5 py-2.5 rounded-xl bg-secondary border border-border hover:border-border-strong text-xs font-bold text-foreground whitespace-nowrap cursor-pointer tabular-nums"
            >
              Treffer ({results.length}) ↓
            </button>
          </div>

          {/* Advanced Filters (collapsible on mobile, always expanded on md+ desktop) */}
          <div className={`${showMobileFilters ? "block" : "hidden"} md:block space-y-5`}>
          {/* Row 3: Regie (Director) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-foreground">
              <span className="flex items-center gap-1.5 text-primary-text">
                🎬 Regie (Director)
              </span>
              {director && (
                <button
                  type="button"
                  onClick={() => setDirector("")}
                  className="min-h-[44px] md:min-h-0 text-[11px] text-muted-foreground hover:text-rose-600 dark:hover:text-rose-400 flex items-center gap-1 transition cursor-pointer"
                >
                  <span>Zurücksetzen</span>
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
            <input
              type="text"
              value={director}
              onChange={(e) => setDirector(e.target.value)}
              placeholder="Name des Regisseurs eingeben (z. B. Christopher Nolan, Tarantino, Scorsese)..."
              className="w-full min-h-[44px] md:min-h-0 px-3.5 py-2 bg-input border border-border rounded-xl text-xs sm:text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/60"
            />
            <div className="flex flex-wrap gap-1.5 pt-1">
              {POPULAR_DIRECTORS.map((name) => {
                const isSelected = director.toLowerCase().trim() === name.toLowerCase().trim();
                return (
                  <button
                    key={name}
                    type="button"
                    onClick={() => setDirector(isSelected ? "" : name)}
                    className={`min-h-[44px] md:min-h-0 px-2.5 py-1 rounded-lg text-xs font-medium transition cursor-pointer ${
                      isSelected
                        ? "bg-primary text-primary-foreground font-bold shadow-sm"
                        : "bg-muted text-muted-foreground hover:text-foreground border border-border hover:border-border-strong"
                    }`}
                  >
                    {name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Row 4: Schauspieler:in (Cast) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-foreground">
              <span className="flex items-center gap-1.5 text-cyan-700 dark:text-cyan-400">
                🎭 Schauspieler:in (Cast)
              </span>
              {actor && (
                <button
                  type="button"
                  onClick={() => setActor("")}
                  className="min-h-[44px] md:min-h-0 text-[11px] text-muted-foreground hover:text-rose-600 dark:hover:text-rose-400 flex items-center gap-1 transition cursor-pointer"
                >
                  <span>Zurücksetzen</span>
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
            <input
              type="text"
              value={actor}
              onChange={(e) => setActor(e.target.value)}
              placeholder="Schauspieler:in suchen (z. B. Leonardo DiCaprio, Cillian Murphy)..."
              className="w-full min-h-[44px] md:min-h-0 px-3.5 py-2 bg-input border border-border rounded-xl text-xs sm:text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-cyan-500/60"
            />

            {/* Resolved Actor Spotlight Card with Direct Profile Link */}
            {selectedActorPerson && (
              <div className="p-2.5 rounded-xl bg-secondary border border-border-strong flex items-center justify-between gap-3 animate-in fade-in">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-10 h-10 rounded-full overflow-hidden bg-muted flex-shrink-0 relative border border-border-strong">
                    {selectedActorPerson.profilePath ? (
                      <Image
                        src={`https://image.tmdb.org/t/p/w185${selectedActorPerson.profilePath}`}
                        alt={selectedActorPerson.name}
                        fill
                        sizes="40px"
                        className="object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                        <User className="w-4 h-4" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-foreground block truncate">
                      {selectedActorPerson.name}
                    </span>
                    <span className="text-[10px] text-muted-foreground block truncate">
                      {selectedActorPerson.knownFor || "Schauspieler:in"}
                    </span>
                  </div>
                </div>

                <Link
                  href={`/person/${selectedActorPerson.id}`}
                  className="flex items-center gap-1 min-h-[44px] md:min-h-0 px-3 py-1.5 rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground text-xs font-bold transition flex-shrink-0 shadow-sm cursor-pointer"
                >
                  <span>Profil ansehen</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {POPULAR_ACTORS.map((name) => {
                const isSelected = actor.toLowerCase().trim() === name.toLowerCase().trim();
                return (
                  <button
                    key={name}
                    type="button"
                    onClick={() => setActor(isSelected ? "" : name)}
                    className={`min-h-[44px] md:min-h-0 px-2.5 py-1 rounded-lg text-xs font-medium transition cursor-pointer ${
                      isSelected
                        ? "bg-cyan-500/15 text-cyan-800 dark:text-cyan-300 border border-cyan-500/45 font-bold"
                        : "bg-muted text-muted-foreground hover:text-foreground border border-border hover:border-border-strong"
                    }`}
                  >
                    {name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Row 5: Herkunftsland */}
          <div className="space-y-2">
            <div className="text-xs font-bold text-foreground flex items-center gap-1.5">
              <span>🌍 Herkunftsland</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {COUNTRIES.map((c) => {
                const isSelected = country === c.code;
                return (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => setCountry(c.code)}
                    className={`flex items-center gap-1.5 min-h-[44px] md:min-h-0 px-3 py-1.5 rounded-xl text-xs font-medium transition cursor-pointer ${
                      isSelected
                        ? "bg-primary text-primary-foreground font-bold shadow-sm"
                        : "bg-muted text-muted-foreground hover:text-foreground border border-border hover:border-border-strong"
                    }`}
                  >
                    <span>{c.flag}</span>
                    <span>{c.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Row 6: Kategorien & Genres */}
          <div className="space-y-2">
            <div className="text-xs font-bold text-foreground flex items-center gap-1.5">
              <span>🏷️ Kategorie &amp; Genre</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {EXTENDED_GENRES.map((g) => {
                const isSelected = genreId === g.id;
                return (
                  <button
                    key={g.label}
                    type="button"
                    onClick={() => setGenreId(g.id)}
                    className={`flex items-center gap-1.5 min-h-[44px] md:min-h-0 px-3 py-1.5 rounded-xl text-xs font-medium transition cursor-pointer ${
                      isSelected
                        ? "bg-primary text-primary-foreground font-bold shadow-sm"
                        : "bg-muted text-muted-foreground hover:text-foreground border border-border hover:border-border-strong"
                    }`}
                  >
                    <span>{g.emoji}</span>
                    <span>{g.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Row 7: Mindestbewertung & Ära */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
            {/* Mindestbewertung */}
            <div className="space-y-2">
              <span className="text-xs font-bold text-foreground block">
                ⭐ Mindestbewertung (TMDB)
              </span>
              <div className="flex flex-wrap gap-1.5">
                {RATINGS.map((r) => {
                  const isSelected = minRating === r.value;
                  return (
                    <button
                      key={r.value}
                      type="button"
                      onClick={() => setMinRating(r.value)}
                      className={`min-h-[44px] md:min-h-0 px-3 py-1.5 rounded-xl text-xs font-medium transition cursor-pointer tabular-nums ${
                        isSelected
                          ? "bg-primary text-primary-foreground font-bold shadow-sm"
                          : "bg-muted text-muted-foreground hover:text-foreground border border-border hover:border-border-strong"
                      }`}
                    >
                      {r.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Erscheinungsjahr / Ära */}
            <div className="space-y-2">
              <span className="text-xs font-bold text-foreground block">
                📅 Erscheinungsjahr &amp; Zeitraum
              </span>
              <div className="flex flex-wrap gap-1.5">
                {ERAS.map((itemEra) => {
                  const isSelected = era === itemEra.id;
                  return (
                    <button
                      key={itemEra.id}
                      type="button"
                      onClick={() => setEra(itemEra.id)}
                      className={`min-h-[44px] md:min-h-0 px-3 py-1.5 rounded-xl text-xs font-medium transition cursor-pointer tabular-nums ${
                        isSelected
                          ? "bg-primary text-primary-foreground font-bold shadow-sm"
                          : "bg-muted text-muted-foreground hover:text-foreground border border-border hover:border-border-strong"
                      }`}
                    >
                      {itemEra.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          </div>
        </div>

        {/* Results Header Bar */}
        <div id="search-results" className="flex flex-wrap items-center justify-between gap-3 pt-2 scroll-mt-20">
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-bold text-foreground tabular-nums">
              Gefundene Titel ({results.length})
            </h2>
            {loading && <Loader2 className="w-4 h-4 text-primary-text animate-spin" />}
          </div>

          {/* Active Filter Chips Preview */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
            {director && (
              <button
                type="button"
                onClick={() => setDirector("")}
                aria-label="Regie-Filter entfernen"
                className="min-h-[44px] md:min-h-0 px-3 py-1.5 md:px-2.5 md:py-1 rounded-lg bg-primary-soft text-primary-text border border-primary/30 inline-flex items-center gap-1.5 hover:text-foreground cursor-pointer transition"
              >
                <span>Regie: {director}</span>
                <X className="w-3.5 h-3.5 md:w-3 md:h-3" aria-hidden="true" />
              </button>
            )}
            {actor && (
              <button
                type="button"
                onClick={() => setActor("")}
                aria-label="Cast-Filter entfernen"
                className="min-h-[44px] md:min-h-0 px-3 py-1.5 md:px-2.5 md:py-1 rounded-lg bg-cyan-500/12 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30 inline-flex items-center gap-1.5 hover:text-foreground cursor-pointer transition"
              >
                <span>Cast: {actor}</span>
                <X className="w-3.5 h-3.5 md:w-3 md:h-3" aria-hidden="true" />
              </button>
            )}
            {genreId && (
              <button
                type="button"
                onClick={() => setGenreId(null)}
                aria-label="Genre-Filter entfernen"
                className="min-h-[44px] md:min-h-0 px-3 py-1.5 md:px-2.5 md:py-1 rounded-lg bg-purple-500/12 text-purple-700 dark:text-purple-300 border border-purple-500/30 inline-flex items-center gap-1.5 hover:text-foreground cursor-pointer transition"
              >
                <span>Genre: {EXTENDED_GENRES.find((g) => g.id === genreId)?.label}</span>
                <X className="w-3.5 h-3.5 md:w-3 md:h-3" aria-hidden="true" />
              </button>
            )}
            {country !== "ALL" && (
              <button
                type="button"
                onClick={() => setCountry("ALL")}
                aria-label="Länder-Filter entfernen"
                className="min-h-[44px] md:min-h-0 px-3 py-1.5 md:px-2.5 md:py-1 rounded-lg bg-blue-500/12 text-blue-700 dark:text-blue-300 border border-blue-500/30 inline-flex items-center gap-1.5 hover:text-foreground cursor-pointer transition"
              >
                <span>Land: {COUNTRIES.find((c) => c.code === country)?.label}</span>
                <X className="w-3.5 h-3.5 md:w-3 md:h-3" aria-hidden="true" />
              </button>
            )}
            {minRating > 0 && (
              <button
                type="button"
                onClick={() => setMinRating(0)}
                aria-label="Bewertungs-Filter entfernen"
                className="min-h-[44px] md:min-h-0 px-3 py-1.5 md:px-2.5 md:py-1 rounded-lg bg-primary-soft text-primary-text border border-primary/30 inline-flex items-center gap-1.5 tabular-nums hover:text-foreground cursor-pointer transition"
              >
                <span>★ {minRating}+</span>
                <X className="w-3.5 h-3.5 md:w-3 md:h-3" aria-hidden="true" />
              </button>
            )}
            {era !== "all" && (
              <button
                type="button"
                onClick={() => setEra("all")}
                aria-label="Zeitraum-Filter entfernen"
                className="min-h-[44px] md:min-h-0 px-3 py-1.5 md:px-2.5 md:py-1 rounded-lg bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 inline-flex items-center gap-1.5 tabular-nums hover:text-foreground cursor-pointer transition"
              >
                <span>{ERAS.find((e) => e.id === era)?.label}</span>
                <X className="w-3.5 h-3.5 md:w-3 md:h-3" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Matching Person Spotlight Banner */}
        {matchingPersons.length > 0 && (
          <div className="p-4 rounded-2xl bg-card border border-primary/30 shadow-sm space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-bold text-primary-text uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5 text-primary-text" />
              <span>Passende Schauspieler:innen &amp; Filmschaffende gefunden:</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
              {matchingPersons.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-secondary border border-border hover:border-primary/40 transition"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-10 h-10 rounded-full overflow-hidden bg-muted flex-shrink-0 relative border border-primary/30">
                      {p.profilePath ? (
                        <Image
                          src={`https://image.tmdb.org/t/p/w185${p.profilePath}`}
                          alt={p.name}
                          fill
                          sizes="40px"
                          className="object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                          <User className="w-4 h-4" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <span className="text-xs font-bold text-foreground block truncate">
                        {p.name}
                      </span>
                      <span className="text-[10px] text-muted-foreground block truncate">
                        {p.knownFor || "Schauspieler:in"}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <button
                      type="button"
                      onClick={() => setActor(p.name)}
                      className="min-h-[44px] md:min-h-0 px-2.5 py-1 rounded-lg bg-muted hover:bg-card text-foreground text-[11px] font-semibold border border-border hover:border-border-strong transition cursor-pointer"
                      title={`Filme mit ${p.name} filtern`}
                    >
                      Filtern
                    </button>
                    <Link
                      href={`/person/${p.id}`}
                      className="flex items-center gap-1 min-h-[44px] md:min-h-0 px-2.5 py-1 rounded-lg bg-primary hover:bg-primary-hover text-primary-foreground text-[11px] font-bold transition shadow-sm cursor-pointer"
                    >
                      <span>Profil</span>
                      <ChevronRight className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Results Media Grid */}
        {loading && results.length === 0 ? (
          <div className="py-24 flex flex-col items-center justify-center text-muted-foreground gap-3">
            <Loader2 className="w-10 h-10 text-primary-text animate-spin" />
            <p className="text-sm font-medium">Filtere Filme und Serien aus der TMDB-Datenbank...</p>
          </div>
        ) : results.length > 0 ? (
          <div className="space-y-8">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-5">
              {results.map((item) => (
                <MediaCard key={`${item.mediaType}-${item.id}`} item={item} />
              ))}
            </div>

            {hasMore ? (
              <div className="flex justify-center pt-2">
                <button
                  type="button"
                  onClick={handleLoadMore}
                  disabled={loadingMore || loading}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-3 rounded-xl bg-card hover:bg-muted border border-border hover:border-primary/40 text-primary-text font-bold text-sm transition shadow-sm cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {loadingMore ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Lade weitere Titel...</span>
                    </>
                  ) : (
                    <>
                      <ChevronDown className="w-4 h-4 text-primary-text" />
                      <span>Mehr laden</span>
                    </>
                  )}
                </button>
              </div>
            ) : (
              !loading && (
                <p className="text-center text-xs text-muted-foreground pt-2">
                  Alle verfügbaren Ergebnisse angezeigt
                </p>
              )
            )}
          </div>
        ) : (
          <div className="py-24 text-center rounded-2xl bg-card border border-border p-8 space-y-4">
            <p className="text-lg text-foreground font-bold">
              Keine Filme oder Serien für diese Filterkombination gefunden.
            </p>
            <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto">
              Versuche die Mindestbewertung zu verringern oder einzelne Filter wie Regie, Cast oder
              das Herkunftsland zurückzusetzen.
            </p>
            <div>
              <button
                type="button"
                onClick={resetAllFilters}
                className="inline-flex items-center gap-2 min-h-[44px] md:min-h-0 px-4 py-2 bg-primary hover:bg-primary-hover text-primary-foreground font-bold text-xs rounded-xl transition shadow-sm cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Alle Filter zurücksetzen</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function ExtendedSearchPage() {
  return (
    <div className="min-h-[calc(100dvh-4rem)] bg-background text-foreground">
      <Suspense
        fallback={
          <div className="min-h-[calc(100dvh-4rem)] bg-background flex items-center justify-center text-muted-foreground gap-3">
            <Loader2 className="w-8 h-8 text-primary-text animate-spin" />
            <span>Extended Search wird geladen...</span>
          </div>
        }
      >
        <ExtendedSearchContent />
      </Suspense>
    </div>
  );
}
