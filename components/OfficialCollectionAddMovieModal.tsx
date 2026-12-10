"use client";

import React, { useState, useEffect, useMemo } from "react";
import Image from "next/image";
import type { CollectionMovie, CollectionUniverse } from "@/lib/collections";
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
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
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
      setSearchResults([]);
      setSelectedSubGroup("");
    }
  }, [isOpen]);

  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setSearchResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await fetch(`/api/tmdb/search?q=${encodeURIComponent(q)}`);
        if (res.ok) {
          const data = await res.json();
          setSearchResults((data.results || []).slice(0, 10));
        }
      } catch {
        setSearchResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 260);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  if (!isOpen) return null;

  const isAlreadyInCollection = (id: number, mediaType?: string) => {
    const mt = mediaType === "tv" ? "tv" : "movie";
    return existingMovies.some((m) => m.id === id && (m.mediaType || "movie") === mt);
  };

  const handleAdd = async (item: any) => {
    const mediaType: "movie" | "tv" = item.mediaType === "tv" ? "tv" : "movie";
    const key = `${mediaType}_${item.id}`;
    if (addingKey || isAlreadyInCollection(item.id, mediaType)) return;

    setAddingKey(key);
    try {
      const res = await addMovieToOfficialCollection(collection.id, {
        id: Number(item.id),
        title: String(item.title || item.name || ""),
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
      panelClassName="bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[88dvh]"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-[var(--border-subtle)]">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-500 mb-0.5">
            <Layers className="w-3.5 h-3.5" />
            <span>Admin • Offizielle Kollektion erweitern</span>
          </div>
          <h2 className="text-lg sm:text-xl font-black text-[var(--text-primary)] truncate">
            {collection.name}
          </h2>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Suche Filme oder Serien über TMDB und füge sie direkt dieser offiziellen Liste hinzu.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Schließen"
          className="p-2 rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-muted)] transition cursor-pointer shrink-0"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Body */}
      <div className="p-5 overflow-y-auto space-y-5 flex-1">
        {/* Optional SubGroup selector (for franchises with phases/actors) */}
        {(existingSubGroups.length > 0 || collection.subGroupLabel) && (
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[var(--text-secondary)] block">
              {collection.subGroupLabel || "Untergruppe"} (optional für neue Titel)
            </label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              <button
                type="button"
                onClick={() => setSelectedSubGroup("")}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                  selectedSubGroup === ""
                    ? "bg-amber-500 text-black border-amber-500"
                    : "bg-[var(--bg-muted)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]"
                }`}
              >
                Keine
              </button>
              {existingSubGroups.map((sg) => (
                <button
                  key={sg}
                  type="button"
                  onClick={() => setSelectedSubGroup(sg)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                    selectedSubGroup === sg
                      ? "bg-amber-500 text-black border-amber-500"
                      : "bg-[var(--bg-muted)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {sg}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={selectedSubGroup}
              onChange={(e) => setSelectedSubGroup(e.target.value)}
              placeholder="Oder eigene Untergruppe eingeben..."
              maxLength={80}
              className="w-full px-3.5 py-2 rounded-xl bg-[var(--bg-input)] border border-[var(--border-subtle)] focus:border-amber-500 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />
          </div>
        )}

        {/* TMDB Search Input */}
        <div className="space-y-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Film oder Serie auf TMDB suchen (z. B. Andor, The Odyssey)..."
              autoFocus
              className="w-full pl-10 pr-10 py-3 rounded-2xl bg-[var(--bg-input)] border border-[var(--border-subtle)] focus:border-amber-500 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none transition"
            />
            {isSearching && (
              <Loader2 className="w-4 h-4 text-amber-500 animate-spin absolute right-3.5 top-1/2 -translate-y-1/2" />
            )}
          </div>

          {/* Search Results */}
          {searchQuery.trim().length >= 2 && (
            <div className="space-y-2">
              {!isSearching && searchResults.length === 0 ? (
                <div className="p-4 rounded-2xl bg-[var(--bg-muted)]/60 border border-[var(--border-subtle)] text-center text-xs text-[var(--text-secondary)]">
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
                      className="flex items-center justify-between gap-3 p-2.5 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)]"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-14 rounded-lg overflow-hidden bg-[var(--bg-muted)] shrink-0 relative border border-[var(--border-subtle)]">
                          {item.posterPath ? (
                            <Image
                              src={`https://image.tmdb.org/t/p/w154${item.posterPath}`}
                              alt={item.title || ""}
                              fill
                              sizes="40px"
                              className="object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[var(--text-muted)]">
                              {mediaType === "tv" ? (
                                <Tv className="w-4 h-4" />
                              ) : (
                                <Film className="w-4 h-4" />
                              )}
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-[var(--text-primary)] truncate">
                            {item.title}
                          </div>
                          <div className="flex items-center gap-2 text-[11px] text-[var(--text-secondary)] mt-0.5">
                            <span className="inline-flex items-center gap-1">
                              {mediaType === "tv" ? (
                                <>
                                  <Tv className="w-3 h-3 text-purple-400" />
                                  <span>Serie</span>
                                </>
                              ) : (
                                <>
                                  <Film className="w-3 h-3 text-amber-500" />
                                  <span>Film</span>
                                </>
                              )}
                            </span>
                            {item.releaseYear && <span>• {item.releaseYear}</span>}
                            {typeof item.voteAverage === "number" && item.voteAverage > 0 && (
                              <span className="inline-flex items-center gap-0.5 text-amber-500 font-semibold">
                                <Star className="w-3 h-3 fill-amber-500" />
                                {item.voteAverage.toFixed(1)}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {alreadyAdded ? (
                        <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-500 text-xs font-bold shrink-0">
                          <Check className="w-3.5 h-3.5" />
                          <span>Enthalten</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleAdd(item)}
                          disabled={Boolean(addingKey)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-black text-xs font-black transition shrink-0 cursor-pointer"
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
          <div className="pt-4 border-t border-[var(--border-subtle)] space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-black uppercase tracking-wider text-[var(--text-secondary)]">
                Vom Admin ergänzte Titel ({adminAddedMovies.length})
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
                    className="flex items-center justify-between gap-3 p-2 rounded-xl bg-[var(--bg-muted)]/60 border border-[var(--border-subtle)]"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-11 rounded overflow-hidden bg-[var(--bg-secondary)] shrink-0 relative">
                        {movie.posterPath ? (
                          <Image
                            src={`https://image.tmdb.org/t/p/w154${movie.posterPath}`}
                            alt={movie.title}
                            fill
                            sizes="32px"
                            className="object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[var(--text-muted)]">
                            <Film className="w-3.5 h-3.5" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[var(--text-primary)] truncate">
                          {movie.title}
                        </div>
                        <div className="text-[11px] text-[var(--text-secondary)] truncate">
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
                      className="p-2 rounded-lg text-rose-400 hover:bg-rose-500/15 transition cursor-pointer shrink-0 disabled:opacity-50"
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
      <div className="px-5 py-3.5 border-t border-[var(--border-subtle)] flex items-center justify-end bg-[var(--bg-secondary)]/50">
        <button
          type="button"
          onClick={onClose}
          className="px-5 py-2 rounded-xl bg-[var(--bg-muted)] hover:bg-[var(--border-subtle)] text-[var(--text-primary)] text-xs font-bold transition cursor-pointer"
        >
          Fertig
        </button>
      </div>
    </BottomSheetDialog>
  );
}
