import { NextResponse } from "next/server";
import { requireUserSession } from "@/lib/auth";
import {
  ADVENT_ENTRIES,
  AdventDoorPayload,
  AdventEntry,
  getAdventEntryByDay,
  getBerlinDateParts,
  getUnlockedMaxDay,
  isAdventPopupSeason,
  isChristmasSeason,
  normalizePreviewDay,
} from "@/lib/advent";
import { getUserAdventOpenedDays, openUserAdventDoor } from "@/lib/store";

export const dynamic = "force-dynamic";

function isLocalDevPreviewAllowed(isAdmin?: boolean): boolean {
  return Boolean(isAdmin || process.env.NODE_ENV === "development");
}

function buildDoors(unlockedMaxDay: number, openedDays: number[]): AdventDoorPayload[] {
  const openedSet = new Set(openedDays);
  const doors: AdventDoorPayload[] = [];

  for (let day = 1; day <= 24; day++) {
    const unlocked = day <= unlockedMaxDay;
    const opened = unlocked && openedSet.has(day);

    if (opened) {
      const entry = getAdventEntryByDay(day);
      doors.push({ day, unlocked: true, opened: true, entry });
    } else {
      doors.push({ day, unlocked, opened: false });
    }
  }

  return doors;
}

export async function GET(req: Request) {
  const auth = await requireUserSession();
  const canPreview = isLocalDevPreviewAllowed(auth?.isAdmin);
  const { searchParams } = new URL(req.url);
  const requestedPreview = normalizePreviewDay(searchParams.get("previewDay"));
  const previewDay = canPreview ? requestedPreview : null;

  const now = new Date();
  const berlin = getBerlinDateParts(now, previewDay);
  const unlockedMaxDay = getUnlockedMaxDay(now, previewDay);
  const christmasSeason = isChristmasSeason(now, previewDay);
  const popupSeason = isAdventPopupSeason(now, previewDay);

  const openedDays = auth
    ? await getUserAdventOpenedDays(auth.userId, berlin.year)
    : [];

  return NextResponse.json(
    {
      year: berlin.year,
      todayDay: berlin.month === 12 ? berlin.day : 0,
      dateKey: berlin.dateKey,
      unlockedMaxDay,
      isChristmasSeason: christmasSeason,
      isPopupSeason: popupSeason,
      isAuthenticated: Boolean(auth),
      isAdmin: Boolean(auth?.isAdmin),
      canPreview,
      activePreviewDay: previewDay,
      openedDays,
      doors: buildDoors(unlockedMaxDay, openedDays),
    },
    {
      headers: { "Cache-Control": "no-store" },
    }
  );
}

export async function POST(req: Request) {
  const auth = await requireUserSession();
  const canPreview = isLocalDevPreviewAllowed(auth?.isAdmin);
  const body = await req.json().catch(() => ({}));

  const requestedPreview = normalizePreviewDay(body?.previewDay);
  const previewDay = canPreview ? requestedPreview : null;

  const now = new Date();
  const berlin = getBerlinDateParts(now, previewDay);
  const unlockedMaxDay = getUnlockedMaxDay(now, previewDay);

  // Dev/Admin convenience action: open all currently unlocked doors (up to 24) at once
  if (body?.openAll === true) {
    if (!canPreview) {
      return NextResponse.json({ error: "Nicht erlaubt." }, { status: 403 });
    }
    const maxToOpen = Math.max(1, Math.min(24, unlockedMaxDay || 24));
    const entries: AdventEntry[] = ADVENT_ENTRIES.filter((e) => e.day <= maxToOpen);
    let openedDays = entries.map((e) => e.day);

    if (auth) {
      openedDays = await openUserAdventDoor(auth.userId, berlin.year, openedDays);
    }

    return NextResponse.json({
      openedDays,
      entries,
      persisted: Boolean(auth),
    });
  }

  const day = typeof body?.day === "number" ? body.day : Number(body?.day);
  if (!Number.isInteger(day) || day < 1 || day > 24) {
    return NextResponse.json({ error: "Ungültiges Türchen (1–24)." }, { status: 400 });
  }

  if (day > unlockedMaxDay) {
    return NextResponse.json(
      { error: `Türchen ${day} öffnet sich erst am ${day}. Dezember.` },
      { status: 403 }
    );
  }

  const entry = getAdventEntryByDay(day);
  if (!entry) {
    return NextResponse.json({ error: "Eintrag nicht gefunden." }, { status: 404 });
  }

  if (auth) {
    const openedDays = await openUserAdventDoor(auth.userId, berlin.year, day);
    return NextResponse.json({
      day,
      openedDays,
      entry,
      persisted: true,
    });
  }

  return NextResponse.json({
    day,
    openedDays: [day],
    entry,
    persisted: false,
  });
}
