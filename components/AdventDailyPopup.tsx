"use client";

import React, { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Gift, Snowflake, X } from "lucide-react";
import { BottomSheetDialog } from "./BottomSheetDialog";
import {
  getBerlinDateParts,
  isAdventPopupSeason,
  readGuestOpenedDays,
} from "@/lib/advent";
import { getLatestRelease, SEEN_RELEASE_STORAGE_KEY } from "@/lib/changelog";

const DISMISSED_DATE_STORAGE_KEY = "cinecircle_advent_popup_dismissed_date";
const MUTED_YEAR_STORAGE_KEY = "cinecircle_advent_popup_muted_year";
const EXCLUDED_PATH_PREFIXES = ["/advent", "/login", "/register", "/offline"];

function safeReadStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeWriteStorage(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // ignore storage errors
  }
}

export function AdventDailyPopup() {
  const pathname = usePathname() || "";
  const router = useRouter();
  const { status } = useSession();

  const [isOpen, setIsOpen] = useState(false);
  const [todayDay, setTodayDay] = useState<number>(0);
  const [dateKey, setDateKey] = useState<string>("");
  const [year, setYear] = useState<number>(0);

  const isExcludedRoute = EXCLUDED_PATH_PREFIXES.some((prefix) =>
    pathname.startsWith(prefix)
  );

  useEffect(() => {
    if (isExcludedRoute || status === "loading") return;

    // Quickly bail out before fetching if client Berlin date is outside Dec 1–24
    // (unless an admin preview override env var is active, checked via API).
    const localBerlin = getBerlinDateParts();
    if (!isAdventPopupSeason()) return;

    if (safeReadStorage(DISMISSED_DATE_STORAGE_KEY) === localBerlin.dateKey) {
      return;
    }
    if (safeReadStorage(MUTED_YEAR_STORAGE_KEY) === String(localBerlin.year)) {
      return;
    }

    // Never collide with an unseen WhatsNewModal on the same visit
    const latestRelease = getLatestRelease();
    if (
      latestRelease &&
      status === "authenticated" &&
      safeReadStorage(SEEN_RELEASE_STORAGE_KEY) !== latestRelease.id
    ) {
      return;
    }

    const controller = new AbortController();

    fetch("/api/advent", { signal: controller.signal, cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            year?: number;
            todayDay?: number;
            dateKey?: string;
            isPopupSeason?: boolean;
            isAuthenticated?: boolean;
            openedDays?: number[];
          } | null
        ) => {
          if (!data || controller.signal.aborted) return;
          if (!data.isPopupSeason || !data.todayDay || data.todayDay < 1 || data.todayDay > 24) {
            return;
          }
          const resolvedYear = data.year || localBerlin.year;
          const resolvedDateKey = data.dateKey || localBerlin.dateKey;

          if (safeReadStorage(DISMISSED_DATE_STORAGE_KEY) === resolvedDateKey) return;
          if (safeReadStorage(MUTED_YEAR_STORAGE_KEY) === String(resolvedYear)) return;

          const openedAlready = Array.isArray(data.openedDays)
            ? data.openedDays.includes(data.todayDay)
            : false;
          const guestOpenedAlready =
            !data.isAuthenticated &&
            readGuestOpenedDays(resolvedYear).includes(data.todayDay);

          if (openedAlready || guestOpenedAlready) return;

          setTodayDay(data.todayDay);
          setDateKey(resolvedDateKey);
          setYear(resolvedYear);
          setIsOpen(true);
        }
      )
      .catch(() => {});

    return () => {
      controller.abort();
    };
  }, [isExcludedRoute, status]);

  const handleDismissToday = useCallback(() => {
    if (dateKey) {
      safeWriteStorage(DISMISSED_DATE_STORAGE_KEY, dateKey);
    }
    setIsOpen(false);
  }, [dateKey]);

  const handleOpenCalendar = useCallback(() => {
    if (dateKey) {
      safeWriteStorage(DISMISSED_DATE_STORAGE_KEY, dateKey);
    }
    setIsOpen(false);
    router.push("/advent?openToday=1");
  }, [dateKey, router]);

  const handleMuteYear = useCallback(() => {
    if (year) {
      safeWriteStorage(MUTED_YEAR_STORAGE_KEY, String(year));
    }
    setIsOpen(false);
  }, [year]);

  if (!isOpen || todayDay < 1) return null;

  return (
    <BottomSheetDialog
      isOpen={isOpen}
      onClose={handleDismissToday}
      ariaLabelledBy="advent-popup-title"
      maxWidthClass="max-w-sm"
      panelClassName="bg-card christmas-card-frame sm:rounded-3xl p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-5 shadow-2xl space-y-4 text-foreground"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30 flex items-center justify-center flex-shrink-0">
            <Gift className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 space-y-1">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
              <Snowflake className="w-3 h-3" aria-hidden="true" />
              <span>{todayDay}. Dezember</span>
            </span>
            <h1 id="advent-popup-title" className="text-base font-black text-foreground leading-snug">
              Türchen {todayDay} wartet auf dich
            </h1>
          </div>
        </div>

        <button
          type="button"
          onClick={handleDismissToday}
          aria-label="Hinweis für heute schließen"
          className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 flex items-center justify-center text-muted-foreground hover:text-foreground p-1.5 rounded-lg hover:bg-muted transition flex-shrink-0 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <p className="text-xs text-muted-foreground leading-relaxed">
        Willst du deinen CineCircle Adventskalender öffnen und den heutigen Weihnachts-Tipp
        aufdecken?
      </p>

      <div className="flex flex-col sm:flex-row gap-2 pt-1">
        <button
          type="button"
          autoFocus
          onClick={handleOpenCalendar}
          className="flex-1 min-h-[44px] sm:min-h-0 px-4 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground font-black text-xs transition cursor-pointer inline-flex items-center justify-center gap-1.5"
        >
          <Gift className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Türchen {todayDay} öffnen</span>
        </button>

        <button
          type="button"
          onClick={handleDismissToday}
          className="min-h-[44px] sm:min-h-0 px-4 py-2.5 rounded-xl bg-muted hover:bg-secondary text-foreground border border-border font-bold text-xs transition cursor-pointer"
        >
          Heute nicht
        </button>
      </div>

      <div className="text-center">
        <button
          type="button"
          onClick={handleMuteYear}
          className="min-h-[44px] sm:min-h-0 inline-flex items-center justify-center px-3 text-[11px] text-muted-foreground hover:text-foreground underline-offset-2 hover:underline transition cursor-pointer"
        >
          Dieses Jahr nicht mehr erinnern
        </button>
      </div>
    </BottomSheetDialog>
  );
}
