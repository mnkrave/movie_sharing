"use client";

import React, { useState, useMemo } from "react";
import { MediaItem, OFFICIAL_MOVIE_GENRES } from "@/lib/tmdb";
import { MediaCard } from "@/components/MediaCard";
import { Search, Filter, X } from "lucide-react";

interface MoviesListClientProps {
  initialMovies: MediaItem[];
}

export function MoviesListClient({ initialMovies }: MoviesListClientProps) {
  const [query, setQuery] = useState("");
  const [selectedDecade, setSelectedDecade] = useState<string>("ALL");
  const [selectedGenre, setSelectedGenre] = useState<number | "ALL">("ALL");
  const [visibleCount, setVisibleCount] = useState(30);

  const MOVIE_GENRES = [
    { id: "ALL", label: "Alle Genres" },
    ...OFFICIAL_MOVIE_GENRES.map((g) => ({ id: g.id, label: g.label })),
  ];

  const filteredMovies = useMemo(() => {
    return initialMovies.filter((movie) => {
      // Search filter
      if (query.trim()) {
        const q = query.toLowerCase();
        const matchesTitle = movie.title.toLowerCase().includes(q);
        const matchesOrig = movie.originalTitle?.toLowerCase().includes(q);
        if (!matchesTitle && !matchesOrig) return false;
      }

      // Genre filter
      if (selectedGenre !== "ALL") {
        if (!movie.genreIds || !movie.genreIds.includes(selectedGenre as number)) {
          return false;
        }
      }

      // Decade filter
      if (selectedDecade !== "ALL" && movie.releaseYear) {
        const year = parseInt(movie.releaseYear, 10);
        if (selectedDecade === "2020s" && year < 2020) return false;
        if (selectedDecade === "2010s" && (year < 2010 || year >= 2020)) return false;
        if (selectedDecade === "2000s" && (year < 2000 || year >= 2010)) return false;
        if (selectedDecade === "1990s" && (year < 1990 || year >= 2000)) return false;
        if (selectedDecade === "classic" && year >= 1990) return false;
      }

      return true;
    });
  }, [initialMovies, query, selectedGenre, selectedDecade]);

  const displayedMovies = filteredMovies.slice(0, visibleCount);

  return (
    <div className="space-y-6">
      {/* Controls: Search, Decade & Genre Filter */}
      <div className="p-4 sm:p-5 rounded-2xl bg-card border border-border space-y-3.5">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          {/* Search inside list */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            <input
              type="search"
              enterKeyHint="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="In den Top-Filmen suchen"
              placeholder="In dieser Liste suchen (z. B. Pate, Batman, Pulp)..."
              className="w-full min-h-[44px] sm:min-h-0 bg-input border border-border rounded-xl py-2 pl-10 pr-11 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:border-primary"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Suche leeren"
                className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 sm:p-1.5 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Decade Filter Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none scroll-fade-x pb-1 md:pb-0">
            {[
              { key: "ALL", label: "Alle Jahre" },
              { key: "2020s", label: "2020er" },
              { key: "2010s", label: "2010er" },
              { key: "2000s", label: "2000er" },
              { key: "1990s", label: "1990er" },
              { key: "classic", label: "Klassiker" },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setSelectedDecade(tab.key)}
                className={`min-h-[44px] sm:min-h-0 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  selectedDecade === tab.key
                    ? "bg-primary text-primary-foreground shadow-sm font-bold"
                    : "bg-muted text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Genre Pill Filter */}
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none scroll-fade-x pt-2 border-t border-border">
          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mr-1 flex-shrink-0">
            Genre:
          </span>
          {MOVIE_GENRES.map((g) => (
            <button
              key={String(g.id)}
              type="button"
              onClick={() => setSelectedGenre(g.id as any)}
              className={`min-h-[44px] sm:min-h-0 px-3 sm:px-2.5 py-1.5 sm:py-1 rounded-lg text-xs font-medium whitespace-nowrap transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                selectedGenre === g.id
                  ? "bg-primary-soft text-primary-text border border-primary/35 font-bold"
                  : "bg-muted/70 text-muted-foreground border border-border hover:text-foreground"
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>
      </div>

      {/* Counter */}
      <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
        <span>
          Zeige {displayedMovies.length} von {filteredMovies.length} Filmen
          {selectedGenre !== "ALL" && (
            <span className="ml-1.5 text-primary-text font-semibold">
              ({MOVIE_GENRES.find((g) => g.id === selectedGenre)?.label})
            </span>
          )}
        </span>
        {(query || selectedGenre !== "ALL" || selectedDecade !== "ALL") && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setSelectedGenre("ALL");
              setSelectedDecade("ALL");
            }}
            className="text-primary-text hover:underline font-semibold cursor-pointer"
          >
            Filter zurücksetzen
          </button>
        )}
      </div>

      {/* Grid */}
      {displayedMovies.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-6">
          {displayedMovies.map((movie) => (
            <MediaCard key={movie.id} item={movie} />
          ))}
        </div>
      ) : (
        <div className="p-12 text-center rounded-2xl bg-card border border-border text-muted-foreground space-y-4">
          <p>Keine Filme gefunden, die zu deinen Such- oder Filterkriterien passen.</p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setSelectedGenre("ALL");
              setSelectedDecade("ALL");
            }}
            className="px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground text-xs font-bold transition shadow-sm cursor-pointer"
          >
            Alle Filter zurücksetzen
          </button>
        </div>
      )}

      {/* Load More Button */}
      {visibleCount < filteredMovies.length && (
        <div className="flex justify-center pt-8">
          <button
            type="button"
            onClick={() => setVisibleCount((prev) => prev + 30)}
            className="px-8 py-3 rounded-xl bg-card hover:bg-muted text-foreground font-bold text-xs border border-border hover:border-primary/40 transition shadow-sm cursor-pointer"
          >
            Weitere Filme laden (+30)
          </button>
        </div>
      )}
    </div>
  );
}
