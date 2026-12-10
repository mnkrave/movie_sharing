"use client";

import React, { useState, useEffect, useMemo } from "react";
import Image from "next/image";
import type { CollectionMovie, CollectionUniverse } from "@/lib/collections";
import type { MediaItem } from "@/lib/tmdb";
import { useTmdbQuickSearch } from "@/lib/useTmdbQuickSearch";
import { useMedia } from "./MediaContext";
import { BottomSheetDialog } from "./BottomSheetDialog";
import {
  X,
  Search,
  Plus,
  Check,
  Film,
  Tv,
  Trash2,
  Star,
  Layers,
  Loader2,
} from "lucide-react";

interface OfficialCollectionAddMovieModalProps {
  isOpen: boolean;
  onClose: () => void;
  collection: CollectionUniverse;
  existingMovies: CollectionMovie[];
  adminAddedMovies: CollectionMovie[];
}

export function OfficialCollectionAddMovieModal({
  isOpen,
  onClose,
  collection,
  existingMovies,
  adminAddedMovies,
}: OfficialCollectionAddMovieModalProps) {
  const { addMovieToOfficialCollection, removeMovieFromOfficialCollection, showToast } = useMedia();

  const [searchQuery, setSearchQuery] = useState("");
  const { results: searchResults, isSearching, resetResults } = useTmdbQuickSearch(searchQuery, {
    limit: 10,
  });
  const [selectedSubGroup, setSelectedSubGroup] = useState("");
  const [addingKey, setAddingKey] = useState<string | null>(null);
  const [removingKey, setRemovingKey] = useState<string | null>(null);

  const existingSubGroups = useMemo(() => {
    const set = new Set<string>();
    existingMovies.forEach((m) => {
      if (m.subGroup) set.add(m.subGroup);
    });
    return Array.from(set);
  }, [existingMovies]);

  useEffect(() => {
    if (!isOpen) {
      setSearchQuery("");
      resetResults();
      setSelectedSubGroup("");
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const isAlreadyInCollection = (id: number, mediaType?: string) => {
    const mt = mediaType === "tv" ? "tv" : "movie";
    return existingMovies.some((m) => m.id === id && (m.mediaType || "movie") === mt);
  };

  const handleAdd = async (item: MediaItem) => {
    const mediaType: "movie" | "tv" = item.mediaType === "tv" ? "tv" : "movie";
    const key = `${mediaType}_${item.id}`;
    if (addingKey || isAlreadyInCollection(item.id, mediaType)) return;

    setAddingKey(key);
    try {
      const res = await addMovieToOfficialCollection(collection.id, {
        id: Number(item.id),
        title: String(item.title || ""),
        releaseYear: String(item.releaseYear || ""),
        posterPath: item.posterPath || null,
        backdropPath: item.backdropPath || null,
        voteAverage: Number(item.voteAverage || 0),
        overview: item.overview ? String(item.overview) : undefined,
        mediaType,
        subGroup: selectedSubGroup.trim() || undefined,
      });

      if (res.ok) {
        showToast(`„${item.title}“ zu „${collection.name}“ hinzugefügt!`, { type: "success" });
      } else {
        showToast(res.error || "Titel konnte nicht hinzugefügt werden.", { type: "error" });
      }
    } finally {
      setAddingKey(null);
    }
  };

  const handleRemove = async (movie: CollectionMovie) => {
    const mediaType: "movie" | "tv" = movie.mediaType === "tv" ? "tv" : "movie";
    const key = `${mediaType}_${movie.id}`;
    if (removingKey) return;

    setRemovingKey(key);
    try {
      const ok = await removeMovieFromOfficialCollection(collection.id, movie.id, mediaType);
      if (ok) {
        showToast(`„${movie.title}“ entfernt.`, { type: "info" });
      } else {
        showToast("Titel konnte nicht entfernt werden.", { type: "error" });
      }
    } finally {
      setRemovingKey(null);
    }
  };

  return (
    <BottomSheetDialog
      isOpen={isOpen}
      onClose={onClose}
      ariaLabel={`Titel zu ${collection.name} hinzufügen`}
      maxWidthClass="max-w-2xl"
      panelClassName="bg-card border border-border text-foreground rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[88dvh]"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-border">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-primary-text mb-0.5">
            <Layers className="w-3.5 h-3.5" />
            <span>Admin • Offizielle Kollektion erweitern</span>
          </div>
          <h2 className="text-lg sm:text-xl font-black text-foreground truncate">
            {collection.name}
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Suche Filme oder Serien über TMDB und füge sie direkt dieser offiziellen Liste hinzu.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Schließen"
          className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 flex items-center justify-center p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted transition cursor-pointer shrink-0"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Body */}
      <div className="p-5 overflow-y-auto space-y-5 flex-1">
        {/* Optional SubGroup selector (for franchises with phases/actors) */}
        {(existingSubGroups.length > 0 || collection.subGroupLabel) && (
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-muted-foreground block">
              {collection.subGroupLabel || "Untergruppe"} (optional für neue Titel)
            </label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {["", ...existingSubGroups].map((sg) => (
                <button
                  key={sg || "__none__"}
                  type="button"
                  onClick={() => setSelectedSubGroup(sg)}
                  className={`min-h-[44px] sm:min-h-0 px-3 py-1.5 sm:px-2.5 sm:py-1 rounded-lg text-xs sm:text-[11px] font-bold border transition cursor-pointer ${
                    selectedSubGroup === sg
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-muted text-muted-foreground border-border hover:text-foreground"
                  }`}
                >
                  {sg || "Keine"}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={selectedSubGroup}
              onChange={(e) => setSelectedSubGroup(e.target.value)}
              placeholder="Oder eigene Untergruppe eingeben..."
              maxLength={80}
              className="w-full px-3.5 py-2 rounded-xl bg-input border border-border focus:border-primary text-xs text-foreground placeholder:text-muted-foreground focus:outline-none"
            />
          </div>
        )}

        {/* TMDB Search Input */}
        <div className="space-y-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              enterKeyHint="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Film oder Serie auf TMDB suchen (z. B. Andor, The Odyssey)..."
              autoFocus
              className="w-full pl-10 pr-10 py-3 rounded-2xl bg-input border border-border focus:border-primary text-sm text-foreground placeholder:text-muted-foreground focus:outline-none transition"
            />
            {isSearching && (
              <Loader2 className="w-4 h-4 text-primary-text animate-spin absolute right-3.5 top-1/2 -translate-y-1/2" />
            )}
          </div>

          {/* Search Results */}
          {searchQuery.trim().length >= 2 && (
            <div className="space-y-2">
              {!isSearching && searchResults.length === 0 ? (
                <div className="p-4 rounded-2xl bg-muted/60 border border-border text-center text-xs text-muted-foreground">
                  Keine passenden Filme oder Serien gefunden.
                </div>
              ) : (
                searchResults.map((item) => {
                  const mediaType: "movie" | "tv" = item.mediaType === "tv" ? "tv" : "movie";
                  const key = `${mediaType}_${item.id}`;
                  const alreadyAdded = isAlreadyInCollection(item.id, mediaType);
                  const isAdding = addingKey === key;

                  return (
                    <div
                      key={key}
                      className="flex items-center justify-between gap-3 p-2.5 rounded-2xl bg-secondary border border-border"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-14 rounded-lg overflow-hidden bg-muted shrink-0 relative border border-border">
                          {item.posterPath ? (
                            <Image
                              src={`https://image.tmdb.org/t/p/w154${item.posterPath}`}
                              alt={item.title || ""}
                              fill
                              sizes="40px"
                              className="object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                              {mediaType === "tv" ? (
                                <Tv className="w-4 h-4" />
                              ) : (
                                <Film className="w-4 h-4" />
                              )}
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-foreground truncate">
                            {item.title}
                          </div>
                          <div className="flex items-center gap-2 text-[11px] text-muted-foreground mt-0.5">
                            <span className="inline-flex items-center gap-1">
                              {mediaType === "tv" ? (
                                <>
                                  <Tv className="w-3 h-3 text-purple-700 dark:text-purple-300" />
                                  <span>Serie</span>
                                </>
                              ) : (
                                <>
                                  <Film className="w-3 h-3 text-primary-text" />
                                  <span>Film</span>
                                </>
                              )}
                            </span>
                            {item.releaseYear && (
                              <span className="tabular-nums">• {item.releaseYear}</span>
                            )}
                            {typeof item.voteAverage === "number" && item.voteAverage > 0 && (
                              <span className="inline-flex items-center gap-0.5 text-primary-text font-semibold tabular-nums">
                                <Star className="w-3 h-3 fill-primary text-primary" />
                                {item.voteAverage.toFixed(1)}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {alreadyAdded ? (
                        <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-bold shrink-0">
                          <Check className="w-3.5 h-3.5" />
                          <span>Enthalten</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleAdd(item)}
                          disabled={Boolean(addingKey)}
                          className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary hover:bg-primary-hover disabled:opacity-50 text-primary-foreground text-xs font-black transition shrink-0 cursor-pointer"
                        >
                          {isAdding ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                          )}
                          <span>Hinzufügen</span>
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>

        {/* List of Admin-Added Movies in this Collection */}
        {adminAddedMovies.length > 0 && (
          <div className="pt-4 border-t border-border space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-black uppercase tracking-wider text-muted-foreground">
                Vom Admin ergänzte Titel (
                <span className="tabular-nums">{adminAddedMovies.length}</span>)
              </h3>
            </div>
            <div className="space-y-2">
              {adminAddedMovies.map((movie) => {
                const mediaType: "movie" | "tv" = movie.mediaType === "tv" ? "tv" : "movie";
                const key = `${mediaType}_${movie.id}`;
                const isRemoving = removingKey === key;

                return (
                  <div
                    key={key}
                    className="flex items-center justify-between gap-3 p-2 rounded-xl bg-muted/60 border border-border"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-11 rounded overflow-hidden bg-secondary shrink-0 relative">
                        {movie.posterPath ? (
                          <Image
                            src={`https://image.tmdb.org/t/p/w154${movie.posterPath}`}
                            alt={movie.title}
                            fill
                            sizes="32px"
                            className="object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                            <Film className="w-3.5 h-3.5" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-foreground truncate">
                          {movie.title}
                        </div>
                        <div className="text-[11px] text-muted-foreground truncate tabular-nums">
                          {mediaType === "tv" ? "Serie" : "Film"}
                          {movie.releaseYear ? ` • ${movie.releaseYear}` : ""}
                          {movie.subGroup ? ` • ${movie.subGroup}` : ""}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRemove(movie)}
                      disabled={Boolean(removingKey)}
                      title="Aus dieser Kollektion entfernen"
                      aria-label={`${movie.title} aus Kollektion entfernen`}
                      className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 flex items-center justify-center p-2 rounded-lg text-rose-700 dark:text-rose-300 hover:bg-rose-500/15 transition cursor-pointer shrink-0 disabled:opacity-50"
                    >
                      {isRemoving ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Trash2 className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="px-5 pt-3.5 pb-[calc(0.875rem+env(safe-area-inset-bottom))] sm:pb-3.5 border-t border-border flex items-center justify-end bg-secondary/50">
        <button
          type="button"
          onClick={onClose}
          className="min-h-[44px] sm:min-h-0 px-5 py-2 rounded-xl bg-muted hover:bg-border text-foreground text-xs font-bold transition cursor-pointer"
        >
          Fertig
        </button>
      </div>
    </BottomSheetDialog>
  );
}
