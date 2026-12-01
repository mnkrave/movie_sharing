"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSession } from "next-auth/react";
import {
  Bookmark,
  Check,
  Gift,
  Lock,
  RotateCcw,
  Snowflake,
  Sparkles,
  Unlock,
} from "lucide-react";
import { AdventDoorModal } from "./AdventDoorModal";
import {
  AdventMotifSvg,
  FairyLightsGarland,
  getAdventMotifPlacement,
} from "./AdventThemeOrnament";
import { useMedia } from "./MediaContext";
import {
  AdventDoorPayload,
  AdventEntry,
  getAdventEntryByDay,
  getGuestAdventStorageKey,
  readGuestOpenedDays,
} from "@/lib/advent";
import { isCurrentUserMatch } from "@/lib/auth-match";

interface AdventApiResponse {
  year: number;
  todayDay: number;
  dateKey: string;
  unlockedMaxDay: number;
  isChristmasSeason: boolean;
  isPopupSeason: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
  canPreview?: boolean;
  activePreviewDay: number | null;
  openedDays: number[];
  doors: AdventDoorPayload[];
}

const ADVENT_FRAME_CLASSES = [
  "advent-frame-crimson",
  "advent-frame-pine",
  "advent-frame-frost",
  "advent-poster-frame",
] as const;

function getAdventFrameClass(day: number): string {
  const row = Math.floor((day - 1) / 6);
  const col = (day - 1) % 6;
  return ADVENT_FRAME_CLASSES[(col + row) % ADVENT_FRAME_CLASSES.length];
}

function writeGuestOpenedDays(year: number, days: number[]) {
  try {
    const unique = Array.from(new Set(days)).sort((a, b) => a - b);
    localStorage.setItem(getGuestAdventStorageKey(year), JSON.stringify(unique));
  } catch {
    // ignore storage errors
  }
}

export function AdventCalendarClient() {
  const { data: session } = useSession();
  const { communityData, showToast } = useMedia();

  const [calendarData, setCalendarData] = useState<AdventApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [openingDay, setOpeningDay] = useState<number | null>(null);
  const [openingAll, setOpeningAll] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState<AdventEntry | null>(null);
  const [previewDay, setPreviewDay] = useState<number | null>(null);
  const autoOpenedRef = useRef(false);

  const myUserId = (session?.user as any)?.id as string | undefined;

  const loadCalendar = useCallback(async (adminPreviewDay: number | null) => {
    try {
      const qs = adminPreviewDay ? `?previewDay=${adminPreviewDay}` : "";
      const res = await fetch(`/api/advent${qs}`, { cache: "no-store" });
      if (!res.ok) return;
      const data: AdventApiResponse = await res.json();

      // For guests, hydrate locally opened doors (capped by server unlockedMaxDay so future days stay locked)
      if (!data.isAuthenticated) {
        const localDays = readGuestOpenedDays(data.year).filter(
          (d) => d <= data.unlockedMaxDay
        );
        if (localDays.length > 0) {
          const localSet = new Set(localDays);
          data.openedDays = Array.from(new Set([...data.openedDays, ...localDays])).sort(
            (a, b) => a - b
          );
          data.doors = data.doors.map((door) => {
            if (door.unlocked && localSet.has(door.day)) {
              return {
                ...door,
                opened: true,
                entry: getAdventEntryByDay(door.day),
              };
            }
            return door;
          });
        }
      }

      setCalendarData(data);
    } catch (err) {
      console.error("Failed to load advent calendar:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCalendar(previewDay);
  }, [loadCalendar, previewDay, session?.user]);

  const handleOpenDoor = useCallback(
    async (door: AdventDoorPayload) => {
      if (!calendarData) return;

      if (!door.unlocked) {
        showToast(`Türchen ${door.day} öffnet sich erst am ${door.day}. Dezember.`, {
          type: "info",
        });
        return;
      }

      if (door.opened && door.entry) {
        setSelectedEntry(door.entry);
        return;
      }

      if (openingDay === door.day) return;
      setOpeningDay(door.day);

      try {
        const res = await fetch("/api/advent", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            day: door.day,
            previewDay: calendarData.canPreview ? previewDay : null,
          }),
        });

        const payload = await res.json().catch(() => ({}));
        if (!res.ok) {
          showToast(payload?.error || "Türchen konnte nicht geöffnet werden.", {
            type: "error",
          });
          return;
        }

        const entry: AdventEntry | undefined = payload.entry;
        if (!entry) return;

        if (!calendarData.isAuthenticated) {
          writeGuestOpenedDays(calendarData.year, [
            ...calendarData.openedDays,
            door.day,
          ]);
        }

        setCalendarData((prev) => {
          if (!prev) return prev;
          const nextOpened = Array.from(new Set([...prev.openedDays, door.day])).sort(
            (a, b) => a - b
          );
          return {
            ...prev,
            openedDays: nextOpened,
            doors: prev.doors.map((d) =>
              d.day === door.day ? { ...d, unlocked: true, opened: true, entry } : d
            ),
          };
        });

        setSelectedEntry(entry);
      } catch {
        showToast("Netzwerkfehler beim Öffnen des Türchens.", { type: "error" });
      } finally {
        setOpeningDay(null);
      }
    },
    [calendarData, openingDay, previewDay, showToast]
  );

  const handleOpenAllPreview = async () => {
    if (!calendarData?.canPreview || openingAll) return;
    setOpeningAll(true);
    try {
      setPreviewDay(24);
      const res = await fetch("/api/advent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ openAll: true, previewDay: 24 }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok || !Array.isArray(payload?.entries)) {
        showToast(payload?.error || "Alle Türchen konnten nicht geöffnet werden.", {
          type: "error",
        });
        return;
      }

      const entries: AdventEntry[] = payload.entries;
      const entryByDay = new Map(entries.map((e) => [e.day, e]));
      const allDays = entries.map((e) => e.day);

      if (!calendarData.isAuthenticated) {
        writeGuestOpenedDays(calendarData.year, allDays);
      }

      setCalendarData((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          todayDay: 24,
          unlockedMaxDay: 24,
          activePreviewDay: 24,
          openedDays: allDays,
          doors: prev.doors.map((d) => ({
            ...d,
            unlocked: true,
            opened: true,
            entry: entryByDay.get(d.day) ?? d.entry,
          })),
        };
      });
    } finally {
      setOpeningAll(false);
    }
  };

  const handleResetPreview = () => {
    if (calendarData && !calendarData.isAuthenticated) {
      try {
        localStorage.removeItem(getGuestAdventStorageKey(calendarData.year));
      } catch {
        // ignore
      }
    }
    setPreviewDay(null);
    loadCalendar(null);
  };

  // Support deep-link from daily popup (/advent?openToday=1)
  useEffect(() => {
    if (!calendarData || autoOpenedRef.current) return;
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("openToday") !== "1") return;
    autoOpenedRef.current = true;

    const targetDay =
      calendarData.todayDay >= 1 && calendarData.todayDay <= 24
        ? calendarData.todayDay
        : calendarData.unlockedMaxDay;
    if (targetDay < 1) return;

    const targetDoor = calendarData.doors.find((d) => d.day === targetDay);
    if (targetDoor && targetDoor.unlocked) {
      handleOpenDoor(targetDoor);
    }
  }, [calendarData, handleOpenDoor]);

  // Index current user's WATCHED / WATCHLIST status for badge indicators on opened doors
  const myStatusByKey = useMemo(() => {
    const map = new Map<string, { status: string; rating?: number | null }>();
    if (!session?.user) return map;
    for (const m of communityData.mediaStatuses) {
      if (
        isCurrentUserMatch(
          { userId: myUserId, name: session.user?.name, email: session.user?.email },
          { userId: m.userId, userName: m.userName }
        )
      ) {
        map.set(`${m.mediaType}_${m.tmdbId}`, {
          status: m.status,
          rating: m.rating,
        });
      }
    }
    return map;
  }, [communityData.mediaStatuses, myUserId, session?.user]);

  const openedCount = calendarData?.openedDays.length ?? 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-500/12 text-rose-700 dark:text-rose-300 border border-rose-500/30 text-xs font-bold uppercase tracking-wider">
            <Snowflake className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Dezember-Special</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-black text-foreground tracking-tight">
            CineCircle Adventskalender
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-2xl">
            24 handverlesene Weihnachtsfilme, Kult-Specials und Serien-Weihnachtsepisoden. Jeden Tag
            wartet ein neues Türchen zum Aufdecken, Bewerten &amp; Vormerken.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-card border border-border shadow-xs text-xs font-bold tabular-nums">
            <Gift className="w-4 h-4 text-primary-text" aria-hidden="true" />
            <span>{openedCount} / 24 Türchen geöffnet</span>
          </div>

          {calendarData && !calendarData.isAuthenticated && (
            <Link
              href="/login"
              className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-primary-soft hover:bg-primary hover:text-primary-foreground text-primary-text border border-primary/30 text-xs font-bold transition"
            >
              <span>Einloggen zum Synchronisieren</span>
            </Link>
          )}
        </div>
      </div>

      {/* Preview / Local Testing Bar (available in dev mode & for admins) */}
      {calendarData?.canPreview && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-2xl bg-card border border-amber-500/30 text-xs shadow-xs">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Sparkles className="w-3.5 h-3.5 text-primary-text flex-shrink-0" aria-hidden="true" />
            <span className="font-bold text-foreground">Test- &amp; Vorschau-Steuerung:</span>
            <span>
              {previewDay ? `Simuliere ${previewDay}. Dezember` : "Live-Datum (Europe/Berlin)"}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Dezember-Tag simulieren"
              value={previewDay ?? ""}
              onChange={(e) => {
                const val = e.target.value ? Number(e.target.value) : null;
                setPreviewDay(val);
              }}
              className="min-h-[44px] sm:min-h-0 bg-input border border-border rounded-xl px-2.5 py-1.5 text-xs font-semibold text-foreground cursor-pointer"
            >
              <option value="">Live-Datum</option>
              {Array.from({ length: 27 }, (_, i) => i + 1).map((d) => (
                <option key={d} value={d}>
                  {d}. Dezember
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setPreviewDay(24)}
              className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-muted hover:bg-secondary text-foreground border border-border font-bold transition cursor-pointer"
            >
              <Unlock className="w-3.5 h-3.5 text-primary-text" aria-hidden="true" />
              <span>Alle 24 freischalten</span>
            </button>

            <button
              type="button"
              disabled={openingAll}
              onClick={handleOpenAllPreview}
              className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground font-bold transition cursor-pointer"
            >
              <Gift className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{openingAll ? "Öffnet…" : "Alle 24 öffnen"}</span>
            </button>

            {previewDay !== null && (
              <button
                type="button"
                onClick={handleResetPreview}
                title="Zurück zum heutigen Tag"
                className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-muted hover:bg-secondary text-muted-foreground hover:text-foreground border border-border font-semibold transition cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Main Scenic Calendar Board with Bright Playful Village & Fairy-Light Poster Frames */}
      <div className="relative rounded-3xl overflow-hidden border-2 border-amber-500/40 shadow-xl bg-[#efe6d5] dark:bg-[#152536]">
        <Image
          src="/images/advent-bg.png"
          alt="Verspielte winterliche Kino-Weihnachtskulisse hinter dem Adventskalender"
          fill
          priority
          sizes="(max-width: 1280px) 100vw, 1280px"
          className="object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-white/10 via-transparent to-amber-950/20 pointer-events-none" />

        {/* Festive Glowing Fairy Lights spanning the top of the board */}
        <div className="relative z-20 pointer-events-none px-2 pt-1">
          <FairyLightsGarland variant="banner" />
        </div>

        {loading || !calendarData ? (
          <div className="relative z-10 grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-4 sm:gap-5 px-4 pb-6 pt-3 sm:px-7 sm:pb-7">
            {Array.from({ length: 24 }, (_, idx) => (
              <div
                key={idx}
                className="aspect-[2/3] rounded-2xl advent-window-closed animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="relative z-10 grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-4 sm:gap-5 px-4 pb-6 pt-3 sm:px-7 sm:pb-7">
            {calendarData.doors.map((door) => {
              const isToday = door.day === calendarData.todayDay;
              const isOpening = openingDay === door.day;

              if (door.opened && door.entry) {
                const entry = door.entry;
                const placement = getAdventMotifPlacement(entry.motifKey);
                const frameClass = getAdventFrameClass(door.day);
                const userState = myStatusByKey.get(`${entry.mediaType}_${entry.tmdbId}`);
                const isWatched = userState?.status === "WATCHED";
                const isWatchlist = userState?.status === "WATCHLIST";

                return (
                  <button
                    key={door.day}
                    type="button"
                    onClick={() => handleOpenDoor(door)}
                    className={`group relative aspect-[2/3] rounded-2xl p-2 ${frameClass} overflow-visible text-left hover:scale-[1.03] transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary`}
                    aria-label={`Türchen ${door.day}: ${entry.title} öffnen`}
                  >
                    {/* Glowing fairy-light garland draped along the top of the poster frame */}
                    <div className="pointer-events-none absolute -top-2.5 inset-x-0.5 z-20">
                      <FairyLightsGarland variant="card" />
                    </div>

                    {/* 3D Floating Easter-Egg Prop overhanging the frame corner */}
                    <span
                      title={entry.motifLabel}
                      aria-hidden="true"
                      className={`pointer-events-none absolute z-30 transition-transform duration-300 group-hover:scale-110 ${placement.positionClass} ${placement.sizeClass} ${placement.tiltClass}`}
                    >
                      <AdventMotifSvg
                        motifKey={entry.motifKey}
                        className="w-full h-full advent-prop-3d"
                      />
                    </span>

                    <div className="relative w-full h-full rounded-xl overflow-hidden border border-rose-900/50 bg-black/80">
                      <Image
                        src={`https://image.tmdb.org/t/p/w342${entry.posterPath}`}
                        alt={entry.title}
                        fill
                        sizes="(max-width: 640px) 31vw, (max-width: 1024px) 23vw, 15vw"
                        className="object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/20 to-black/35" />

                      {/* Top-left: Ornament day seal & user status (kept clear of top-right props) */}
                      <div className="absolute top-2 left-2 flex items-center gap-1.5 z-10">
                        <span className="inline-flex items-center justify-center min-w-[24px] h-6 px-1.5 rounded-full bg-rose-700/95 border border-amber-300/85 text-amber-100 font-black text-[11px] tabular-nums shadow">
                          {door.day}
                        </span>

                        {isWatched ? (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-lg bg-emerald-500 text-slate-950 font-black text-[10px] tabular-nums shadow">
                            <Check className="w-3 h-3 stroke-[2.5]" aria-hidden="true" />
                            {userState?.rating ? `${userState.rating}★` : ""}
                          </span>
                        ) : isWatchlist ? (
                          <span className="inline-flex items-center justify-center p-1 rounded-lg bg-sky-500 text-slate-950 shadow">
                            <Bookmark className="w-3 h-3 fill-current" aria-hidden="true" />
                          </span>
                        ) : null}
                      </div>

                      {/* Bottom title */}
                      <div
                        className={`absolute bottom-1.5 left-2 ${
                          placement.corner === "bottom-right" ? "right-8" : "right-2"
                        }`}
                      >
                        <p className="text-[11px] sm:text-xs font-extrabold text-white leading-tight line-clamp-2 drop-shadow">
                          {entry.title}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              }

              if (door.unlocked) {
                const paletteIndex = door.day % 3;
                const unlockedPalette = isToday
                  ? "advent-today-glow bg-gradient-to-b from-rose-700/85 via-rose-800/85 to-emerald-900/85 border-2 border-amber-300 shadow-[0_0_24px_rgba(245,158,11,0.45)]"
                  : paletteIndex === 0
                  ? "bg-gradient-to-b from-rose-700/75 to-rose-900/80 border-2 border-amber-200/75 hover:border-amber-200"
                  : paletteIndex === 1
                  ? "bg-gradient-to-b from-emerald-700/75 to-emerald-900/80 border-2 border-amber-200/75 hover:border-amber-200"
                  : "bg-gradient-to-b from-amber-600/80 to-amber-800/85 border-2 border-amber-100/80 hover:border-white";

                return (
                  <button
                    key={door.day}
                    type="button"
                    disabled={isOpening}
                    onClick={() => handleOpenDoor(door)}
                    className={`group relative aspect-[2/3] rounded-2xl p-2 sm:p-2.5 flex flex-col items-center justify-between backdrop-blur-sm shadow-lg transition-all duration-200 cursor-pointer hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${unlockedPalette}`}
                    aria-label={
                      isToday
                        ? `Heutiges Türchen ${door.day} öffnen`
                        : `Türchen ${door.day} öffnen`
                    }
                  >
                    {/* Delicate inner ornamental frame */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-1.5 rounded-xl border border-dashed border-amber-100/45"
                    />

                    <div className="relative z-10 w-full flex items-center justify-between px-0.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-amber-100/90">
                        Dez
                      </span>
                      <Gift
                        className="w-4 h-4 text-amber-200 group-hover:scale-110 transition-transform"
                        aria-hidden="true"
                      />
                    </div>

                    <span className="relative z-10 text-3xl sm:text-4xl font-black text-white tracking-tight tabular-nums drop-shadow">
                      {door.day}
                    </span>

                    <span
                      className={`relative z-10 w-full py-1 px-2 rounded-xl text-[10px] sm:text-[11px] font-extrabold text-center transition ${
                        isToday
                          ? "bg-amber-300 text-slate-950 shadow-sm"
                          : "bg-white/20 text-white group-hover:bg-amber-300 group-hover:text-slate-950"
                      }`}
                    >
                      {isOpening ? "Öffnet…" : isToday ? "Heute öffnen" : "Öffnen"}
                    </span>
                  </button>
                );
              }

              // Future locked door: bright frosted snowy windowpane
              return (
                <button
                  key={door.day}
                  type="button"
                  onClick={() => handleOpenDoor(door)}
                  className="group relative aspect-[2/3] rounded-2xl p-2.5 flex flex-col items-center justify-between advent-window-closed backdrop-blur-md text-stone-800 dark:text-amber-100 transition hover:scale-[1.02] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  aria-label={`Türchen ${door.day} (öffnet am ${door.day}. Dezember)`}
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-1.5 rounded-xl border border-dashed border-stone-400/35 dark:border-amber-200/25"
                  />

                  <div className="relative z-10 w-full flex items-center justify-between px-0.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-stone-600 dark:text-amber-200/75 tabular-nums">
                      {door.day}.12.
                    </span>
                    <Lock className="w-3.5 h-3.5 text-stone-500 dark:text-amber-200/65" aria-hidden="true" />
                  </div>

                  <span className="relative z-10 text-3xl sm:text-4xl font-black text-stone-800 dark:text-amber-50 tracking-tight tabular-nums drop-shadow-xs">
                    {door.day}
                  </span>

                  <span className="relative z-10 text-[10px] font-bold text-stone-600 dark:text-amber-200/75">
                    Ab {door.day}. Dez
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Festive Quick-Overview Modal */}
      <AdventDoorModal
        entry={selectedEntry}
        onClose={() => setSelectedEntry(null)}
      />
    </div>
  );
}
