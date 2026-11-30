"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { MediaItem, PersonSearchResult, formatGermanReleaseDate } from "@/lib/tmdb";
import {
  Search,
  X,
  Star,
  Film,
  Tv,
  Loader2,
  Award,
  SlidersHorizontal,
  Sparkles,
  ChevronRight,
  User,
} from "lucide-react";
import Image from "next/image";
import { BottomSheetDialog } from "./BottomSheetDialog";

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectMedia: (item: MediaItem) => void;
  initialMode?: "quick" | "extended";
}

export function SearchModal({
  isOpen,
  onClose,
  onSelectMedia,
}: SearchModalProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<MediaItem[]>([]);
  const [persons, setPersons] = useState<PersonSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery("");
      setResults([]);
      setPersons([]);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      setPersons([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/tmdb/search?q=${encodeURIComponent(query)}`, {
          signal: controller.signal,
        });
        if (!res.ok) {
          throw new Error(`Search failed (${res.status})`);
        }
        const data = await res.json();
        setResults(data.results || []);
        setPersons((data.persons || []).slice(0, 4));
      } catch (err) {
        if ((err as Error)?.name !== "AbortError") {
          console.error("Search error:", err);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 280);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  if (!isOpen) return null;

  return (
    <BottomSheetDialog
      isOpen={isOpen}
      onClose={onClose}
      ariaLabel="Schnellsuche"
      mobilePosition="top"
      showHandle={false}
      maxWidthClass="max-w-2xl"
      panelClassName="bg-card border border-border max-h-[88dvh] sm:max-h-[82dvh] text-foreground"
    >
      {/* Search Bar Row with Quick Input & Extended Search Button on Right */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          inputRef.current?.blur();
        }}
        className="flex items-center gap-1.5 sm:gap-2.5 p-2.5 sm:p-3.5 border-b border-border bg-secondary/70"
      >
        <Search className="w-5 h-5 text-primary-text flex-shrink-0 ml-1 sm:ml-0" />
        <input
          ref={inputRef}
          type="search"
          enterKeyHint="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filme, Serien oder Stars suchen..."
          aria-label="Filme, Serien oder Schauspieler suchen"
          className="w-full min-w-0 flex-1 bg-transparent text-foreground placeholder:text-muted-foreground focus:outline-none text-sm sm:text-base"
        />
        {loading && <Loader2 className="w-5 h-5 text-primary-text animate-spin flex-shrink-0" />}
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label="Suchfeld leeren"
            className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 flex items-center justify-center p-2 sm:p-1 text-muted-foreground hover:text-foreground rounded-lg hover:bg-muted flex-shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        {/* Prominent Extended Search Button on the Right */}
        <Link
          href={query.trim() ? `/search?q=${encodeURIComponent(query)}` : "/search"}
          onClick={onClose}
          className="flex items-center gap-1.5 min-h-[44px] sm:min-h-0 px-2.5 sm:px-3 py-1.5 rounded-xl bg-primary-soft hover:bg-primary/20 border border-primary/35 text-primary-text text-xs font-bold transition flex-shrink-0"
          title="Zur vollständigen Extended Search Seite mit Regie-, Cast- & Länderfiltern"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-primary-text" />
          <span className="sm:hidden">Filter</span>
          <span className="hidden sm:inline">Extended Search</span>
          <ChevronRight className="w-3.5 h-3.5 text-primary-text/80 hidden sm:inline" />
        </Link>

        <button
          type="button"
          onClick={onClose}
          aria-label="Suche schließen"
          className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 flex items-center justify-center p-2 sm:p-1 text-muted-foreground hover:text-foreground rounded-lg hover:bg-muted transition flex-shrink-0 cursor-pointer"
          title="Schließen"
        >
          <X className="w-4 h-4" />
        </button>
      </form>

        {/* Results List */}
        <div className="overflow-y-auto overscroll-contain p-3 divide-y divide-border flex-1">
          {/* Person / Actor Results */}
          {persons.length > 0 && (
            <div className="pb-3 mb-2">
              <div className="flex items-center gap-1.5 px-1 py-1 text-[11px] font-bold text-primary-text uppercase tracking-wider mb-2">
                <Sparkles className="w-3.5 h-3.5 text-primary-text" />
                <span>Schauspieler:innen & Filmschaffende</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {persons.map((person) => (
                  <Link
                    key={person.id}
                    href={`/person/${person.id}`}
                    onClick={onClose}
                    className="flex items-center gap-3 p-2 rounded-xl bg-secondary/70 hover:bg-muted border border-border hover:border-primary/40 transition group"
                  >
                    <div className="w-11 h-11 rounded-full overflow-hidden bg-muted flex-shrink-0 relative border border-primary/30 group-hover:border-primary transition-all">
                      {person.profilePath ? (
                        <Image
                          src={`https://image.tmdb.org/t/p/w185${person.profilePath}`}
                          alt={person.name}
                          fill
                          sizes="44px"
                          className="object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                          <User className="w-5 h-5" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-foreground group-hover:text-primary-text transition truncate">
                          {person.name}
                        </span>
                        <ChevronRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-primary-text group-hover:translate-x-0.5 transition" />
                      </div>
                      <p className="text-[11px] text-muted-foreground truncate">
                        {person.knownFor || (person.department === "Directing" ? "Regisseur:in" : "Schauspieler:in")}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {results.length > 0 ? (
            results.map((item) => (
              <button
                key={`${item.mediaType}-${item.id}`}
                type="button"
                onClick={() => {
                  onSelectMedia(item);
                  onClose();
                }}
                className="w-full min-h-[44px] sm:min-h-0 flex items-center gap-4 p-2.5 rounded-xl text-left hover:bg-muted transition group cursor-pointer"
              >
                <div className="w-12 h-16 bg-muted border border-border rounded-lg overflow-hidden flex-shrink-0 relative">
                  {item.posterPath ? (
                    <Image
                      src={`https://image.tmdb.org/t/p/w154${item.posterPath}`}
                      alt={item.title}
                      fill
                      className="object-cover group-hover:scale-105 transition"
                      sizes="48px"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                      <Film className="w-5 h-5" />
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h4 className="text-foreground font-medium truncate group-hover:text-primary-text transition">
                      {item.title}
                    </h4>
                    {item.oscarInfo && (
                      <span className="flex items-center gap-1 text-[11px] font-semibold bg-primary-soft text-primary-text px-1.5 py-0.5 rounded border border-primary/30 flex-shrink-0">
                        <Award className="w-3 h-3 text-primary-text" />
                        Oscar
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2.5 mt-1 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1 font-mono">
                      {item.mediaType === "tv" ? (
                        <>
                          <Tv className="w-3 h-3 text-cyan-700 dark:text-cyan-300" /> Serie
                        </>
                      ) : (
                        <>
                          <Film className="w-3 h-3 text-primary-text" /> Film
                        </>
                      )}
                    </span>

                    {item.isUpcoming ? (
                      <span className="flex items-center gap-1 text-[11px] font-bold text-primary-text bg-primary-soft px-1.5 py-0.5 rounded border border-primary/30">
                        <Sparkles className="w-2.5 h-2.5 text-primary-text" />
                        <span>
                          {item.releaseDate
                            ? `Erscheint: ${formatGermanReleaseDate(item.releaseDate)}`
                            : "Upcoming"}
                        </span>
                      </span>
                    ) : (
                      <>
                        {item.releaseYear && <span className="tabular-nums">{item.releaseYear}</span>}
                        {item.voteAverage > 0 && (
                          <span className="flex items-center gap-1 text-primary-text font-semibold tabular-nums">
                            <Star className="w-3 h-3 fill-primary text-primary" />
                            {item.voteAverage}
                          </span>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </button>
            ))
          ) : query.trim() ? (
            !loading && persons.length === 0 && (
              <div className="p-8 text-center text-muted-foreground text-sm">
                Keine Ergebnisse für &quot;{query}&quot; gefunden.
                <div className="mt-3">
                  <Link
                    href={`/search?q=${encodeURIComponent(query)}`}
                    onClick={onClose}
                    className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-0 px-2 text-xs text-primary-text hover:underline font-bold"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>In der Extended Search weitersuchen →</span>
                  </Link>
                </div>
              </div>
            )
          ) : (
            <div className="p-8 text-center text-muted-foreground text-sm space-y-4">
              <p className="text-muted-foreground max-w-md mx-auto">
                Tippe den Namen eines Films oder einer Serie ein, um direkt Bewertungen,
                Streaming-Abos und Freunde-Tipps zu sehen.
              </p>
              <div className="pt-2">
                <Link
                  href="/search"
                  onClick={onClose}
                  className="inline-flex items-center gap-2 min-h-[44px] sm:min-h-0 px-4 py-2.5 rounded-xl bg-secondary border border-border-strong hover:border-primary/50 hover:bg-muted text-primary-text text-xs font-bold transition"
                >
                  <SlidersHorizontal className="w-4 h-4 text-primary-text" />
                  <span>Oder gehe zur Extended Search (Regie, Cast, Länder & Genre-Filter)</span>
                  <ChevronRight className="w-4 h-4 text-primary-text" />
                </Link>
              </div>
            </div>
          )}
        </div>
    </BottomSheetDialog>
  );
}
