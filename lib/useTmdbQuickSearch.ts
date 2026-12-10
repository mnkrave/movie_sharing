"use client";

import { useEffect, useState } from "react";
import type { MediaItem, PersonSearchResult } from "./tmdb";

interface UseTmdbQuickSearchOptions {
  minLength?: number;
  debounceMs?: number;
  limit?: number;
  includePersons?: boolean;
}

/**
 * Debounced `/api/tmdb/search` hook with AbortController cleanup.
 */
export function useTmdbQuickSearch(
  query: string,
  options?: UseTmdbQuickSearchOptions
) {
  const minLength = options?.minLength ?? 2;
  const debounceMs = options?.debounceMs ?? 260;
  const limit = options?.limit;
  const includePersons = options?.includePersons ?? false;

  const [results, setResults] = useState<MediaItem[]>([]);
  const [persons, setPersons] = useState<PersonSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    const q = query.trim();
    if (q.length < minLength) {
      setResults([]);
      setPersons([]);
      setIsSearching(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await fetch(`/api/tmdb/search?q=${encodeURIComponent(q)}`, {
          signal: controller.signal,
        });
        if (!res.ok) {
          throw new Error(`Search failed (${res.status})`);
        }
        const data = await res.json();
        const items: MediaItem[] = Array.isArray(data.results) ? data.results : [];
        setResults(typeof limit === "number" ? items.slice(0, limit) : items);
        if (includePersons) {
          setPersons(Array.isArray(data.persons) ? data.persons.slice(0, 4) : []);
        }
      } catch (err) {
        if ((err as Error)?.name !== "AbortError") {
          setResults([]);
          if (includePersons) setPersons([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsSearching(false);
        }
      }
    }, debounceMs);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, minLength, debounceMs, limit, includePersons]);

  const resetResults = () => {
    setResults([]);
    setPersons([]);
  };

  return { results, persons, isSearching, resetResults };
}
