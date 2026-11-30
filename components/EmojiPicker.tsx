"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Search, SmilePlus, X } from "lucide-react";
import { extractLastEmoji } from "@/lib/constants";

interface CompactEmojiItem {
  unicode: string;
  label: string;
  tags?: string[];
  group?: number;
}

interface EmojiGroupItem {
  key: string;
  message: string;
  order: number;
}

interface EmojiCatalog {
  emojis: CompactEmojiItem[];
  groups: EmojiGroupItem[];
}

interface EmojiPickerProps {
  value: string;
  onChange: (emoji: string) => void;
  presets: readonly string[];
  label?: string;
}

const GROUP_ICONS: Record<string, string> = {
  "smileys-emotion": "😀",
  "people-body": "👋",
  "animals-nature": "🐾",
  "food-drink": "🍿",
  "travel-places": "🚀",
  activities: "🎬",
  objects: "💡",
  symbols: "❤️",
  flags: "🏁",
};

const MAX_SEARCH_RESULTS = 120;

let cachedCatalog: EmojiCatalog | null = null;
let catalogPromise: Promise<EmojiCatalog> | null = null;

async function loadEmojiCatalog(): Promise<EmojiCatalog> {
  if (cachedCatalog) return cachedCatalog;
  if (!catalogPromise) {
    catalogPromise = Promise.all([
      import("emojibase-data/de/compact.json"),
      import("emojibase-data/de/messages.json"),
    ])
      .then(([compactMod, messagesMod]) => {
        const rawGroups = (messagesMod.default?.groups || []) as EmojiGroupItem[];
        const groups = rawGroups
          .filter((g) => g.key !== "component")
          .sort((a, b) => a.order - b.order);
        const validOrders = new Set(groups.map((g) => g.order));
        const rawEmojis = (compactMod.default || []) as CompactEmojiItem[];
        const emojis = rawEmojis.filter(
          (item) => typeof item.group === "number" && validOrders.has(item.group)
        );
        cachedCatalog = { emojis, groups };
        return cachedCatalog;
      })
      .catch((err) => {
        catalogPromise = null;
        throw err;
      });
  }
  return catalogPromise;
}

function capitalize(str: string): string {
  return str ? str.charAt(0).toUpperCase() + str.slice(1) : str;
}

export function EmojiPicker({
  value,
  onChange,
  presets,
  label = "Icon wählen",
}: EmojiPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [catalog, setCatalog] = useState<EmojiCatalog | null>(cachedCatalog);
  const [loadError, setLoadError] = useState(false);
  const [activeGroup, setActiveGroup] = useState<number>(
    cachedCatalog?.groups[0]?.order ?? 0
  );
  const [query, setQuery] = useState("");
  const [customDraft, setCustomDraft] = useState("");

  useEffect(() => {
    if (!isOpen || catalog) return;
    let cancelled = false;
    setLoadError(false);
    loadEmojiCatalog()
      .then((loaded) => {
        if (cancelled) return;
        setCatalog(loaded);
        if (loaded.groups.length > 0) {
          setActiveGroup((prev) =>
            loaded.groups.some((g) => g.order === prev) ? prev : loaded.groups[0].order
          );
        }
      })
      .catch(() => {
        if (!cancelled) setLoadError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, catalog]);

  const isPreset = presets.includes(value);
  const trimmedQuery = query.trim().toLowerCase();
  const typedEmoji = useMemo(() => extractLastEmoji(query), [query]);

  const filteredEmojis = useMemo(() => {
    if (!catalog) return [];
    if (!trimmedQuery) {
      return catalog.emojis.filter((item) => item.group === activeGroup);
    }
    const terms = trimmedQuery.split(/\s+/).filter(Boolean);
    const matches: CompactEmojiItem[] = [];
    for (const item of catalog.emojis) {
      const labelLower = item.label.toLowerCase();
      const allMatch = terms.every(
        (term) =>
          labelLower.includes(term) ||
          item.tags?.some((tag) => tag.toLowerCase().includes(term))
      );
      if (allMatch) {
        matches.push(item);
        if (matches.length >= MAX_SEARCH_RESULTS) break;
      }
    }
    return matches;
  }, [catalog, trimmedQuery, activeGroup]);

  const activeGroupLabel = useMemo(() => {
    if (!catalog) return "";
    const found = catalog.groups.find((g) => g.order === activeGroup);
    return found ? capitalize(found.message) : "";
  }, [catalog, activeGroup]);

  const selectEmoji = (picked: string) => {
    onChange(picked);
    setIsOpen(false);
    setQuery("");
    setCustomDraft("");
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      e.stopPropagation();
      if (typedEmoji) {
        selectEmoji(typedEmoji);
      } else if (filteredEmojis.length > 0) {
        selectEmoji(filteredEmojis[0].unicode);
      }
      return;
    }
    if (e.key !== "Escape") return;
    e.preventDefault();
    e.stopPropagation();
    if (query) {
      setQuery("");
    } else {
      setIsOpen(false);
    }
  };

  const handleCustomDraftKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      e.stopPropagation();
      const picked = extractLastEmoji(customDraft);
      if (picked) {
        selectEmoji(picked);
      }
      return;
    }
    if (e.key !== "Escape") return;
    e.preventDefault();
    e.stopPropagation();
    setCustomDraft("");
    setIsOpen(false);
  };

  return (
    <div>
      <label className="block text-xs font-bold text-foreground mb-1.5">{label}</label>

      <div className="flex flex-wrap items-center gap-1.5">
        {!isPreset && value && (
          <button
            type="button"
            onClick={() => setIsOpen((prev) => !prev)}
            aria-label="Aktuelles eigenes Emoji"
            aria-pressed={true}
            className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 sm:w-9 sm:h-9 rounded-xl text-base flex items-center justify-center border bg-primary-soft border-primary scale-105 transition cursor-pointer"
          >
            {value}
          </button>
        )}

        {presets.map((em) => (
          <button
            key={em}
            type="button"
            onClick={() => onChange(em)}
            aria-pressed={value === em}
            className={`min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 sm:w-9 sm:h-9 rounded-xl text-base flex items-center justify-center border transition cursor-pointer ${
              value === em
                ? "bg-primary-soft border-primary scale-105"
                : "bg-muted border-border hover:border-border-strong"
            }`}
          >
            {em}
          </button>
        ))}

        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          className={`min-h-[44px] sm:min-h-0 sm:h-9 px-3 rounded-xl text-xs font-bold border transition flex items-center gap-1.5 cursor-pointer ${
            isOpen
              ? "bg-primary-soft border-primary text-primary-text"
              : "bg-muted border-border text-foreground hover:border-border-strong"
          }`}
        >
          <SmilePlus className="w-3.5 h-3.5" />
          <span>{isOpen ? "Schließen" : "Alle Emojis"}</span>
        </button>
      </div>

      {isOpen && (
        <div className="mt-2.5 p-3 rounded-2xl bg-muted/50 border border-border space-y-2.5">
          {/* Search + Direct OS Keyboard Input */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                maxLength={128}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder="Emoji suchen (z. B. Geist, Musik, Welt)..."
                aria-label="Emojis durchsuchen"
                className="w-full min-h-[44px] sm:min-h-0 sm:h-9 pl-9 pr-11 sm:pr-8 py-1.5 rounded-xl bg-input border border-border focus:border-primary text-base sm:text-xs text-foreground placeholder:text-muted-foreground focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Emoji-Suche leeren"
                  className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 flex items-center justify-center absolute right-1 sm:right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <input
              type="text"
              value={customDraft}
              maxLength={32}
              onChange={(e) => {
                const raw = e.target.value;
                const picked = extractLastEmoji(raw);
                if (picked) {
                  selectEmoji(picked);
                } else {
                  setCustomDraft(raw);
                }
              }}
              onBlur={() => setCustomDraft("")}
              onKeyDown={handleCustomDraftKeyDown}
              placeholder={value}
              aria-label="Eigenes Emoji direkt über Tastatur einfügen"
              title="Eigenes Emoji über Tastatur einfügen (Mac: ⌃⌘Leertaste, Windows: Win + .)"
              className="w-12 shrink-0 min-h-[44px] sm:min-h-0 sm:h-9 rounded-xl bg-input border border-border focus:border-primary text-center text-lg text-foreground placeholder:opacity-70 focus:outline-none"
            />
          </div>

          {typedEmoji && (
            <button
              type="button"
              onClick={() => selectEmoji(typedEmoji)}
              className="w-full min-h-[44px] sm:min-h-0 px-3 py-1.5 rounded-xl bg-primary-soft border border-primary/40 text-xs font-bold text-primary-text flex items-center justify-center gap-2 hover:border-primary transition cursor-pointer"
            >
              <span className="text-base">{typedEmoji}</span>
              <span>„{typedEmoji}“ direkt als Icon verwenden</span>
            </button>
          )}

          {/* Category Tabs (hidden while searching) */}
          {!trimmedQuery && catalog && (
            <div className="flex items-center gap-1 overflow-x-auto scrollbar-none pb-0.5">
              {catalog.groups.map((grp) => {
                const grpLabel = capitalize(grp.message);
                const active = activeGroup === grp.order;
                return (
                  <button
                    key={grp.key}
                    type="button"
                    onClick={() => setActiveGroup(grp.order)}
                    aria-label={grpLabel}
                    title={grpLabel}
                    aria-pressed={active}
                    className={`min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 sm:w-8 sm:h-8 rounded-lg text-base flex items-center justify-center shrink-0 border transition cursor-pointer ${
                      active
                        ? "bg-primary-soft border-primary"
                        : "bg-transparent border-transparent hover:bg-card hover:border-border"
                    }`}
                  >
                    {GROUP_ICONS[grp.key] || "😀"}
                  </button>
                );
              })}
            </div>
          )}

          {/* Status Line */}
          {catalog && (
            <div className="text-[11px] font-semibold text-muted-foreground flex items-center justify-between px-0.5">
              <span>{trimmedQuery ? "Suchergebnisse" : activeGroupLabel}</span>
              {trimmedQuery && (
                <span className="tabular-nums">
                  {filteredEmojis.length}
                  {filteredEmojis.length >= MAX_SEARCH_RESULTS ? "+" : ""} Treffer
                </span>
              )}
            </div>
          )}

          {/* Emoji Grid */}
          {loadError ? (
            <p className="py-4 text-center text-xs text-muted-foreground">
              Emoji-Katalog konnte nicht geladen werden. Du kannst rechts direkt ein Emoji über deine Tastatur einfügen.
            </p>
          ) : !catalog ? (
            <p className="py-6 text-center text-xs text-muted-foreground">Lade Emojis...</p>
          ) : filteredEmojis.length === 0 ? (
            <p className="py-4 text-center text-xs text-muted-foreground">
              Kein passendes Emoji gefunden. Du kannst jedes Emoji auch direkt über das Feld rechts einfügen.
            </p>
          ) : (
            <div className="max-h-52 overflow-y-auto overscroll-contain pr-0.5">
              <div className="grid grid-cols-6 sm:grid-cols-10 gap-1">
                {filteredEmojis.map((item) => {
                  const selected = value === item.unicode;
                  return (
                    <button
                      key={`${item.group ?? "g"}_${item.unicode}`}
                      type="button"
                      title={item.label}
                      aria-label={item.label}
                      aria-pressed={selected}
                      onClick={() => selectEmoji(item.unicode)}
                      className={`min-h-[44px] sm:min-h-0 sm:h-9 rounded-lg text-xl sm:text-lg flex items-center justify-center border transition cursor-pointer ${
                        selected
                          ? "bg-primary-soft border-primary"
                          : "border-transparent hover:bg-card hover:border-border"
                      }`}
                    >
                      {item.unicode}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
