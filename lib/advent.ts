import type { MediaItem } from "./tmdb";
import { EXTRA_CHRISTMAS_CATALOG } from "./christmas-catalog";

export const BERLIN_TIME_ZONE = "Europe/Berlin";

export type AdventMotifKey =
  | "love_actually"
  | "friends"
  | "polar_express"
  | "elf"
  | "klaus"
  | "home_alone"
  | "guardians"
  | "christmas_vacation"
  | "himym"
  | "holdovers"
  | "the_office"
  | "gremlins"
  | "the_holiday"
  | "grinch"
  | "violent_night"
  | "b99"
  | "single_bells"
  | "red_one"
  | "home_alone_2"
  | "night_before"
  | "bad_santa"
  | "hoppenstedts"
  | "muppets"
  | "die_hard";

export interface AdventEpisode {
  code: string;
  title: string;
}

export interface AdventEntry {
  day: number;
  kind: "movie" | "series" | "special";
  icon: string;
  motifKey: AdventMotifKey;
  motifLabel: string;
  tmdbId: number;
  mediaType: "movie" | "tv";
  title: string;
  originalTitle?: string;
  releaseYear: string;
  posterPath: string;
  backdropPath: string;
  voteAverage: number;
  genreIds: number[];
  runtime?: number | null;
  overview: string;
  specialDetails?: string;
  episodes?: AdventEpisode[];
}

export interface AdventDoorPayload {
  day: number;
  unlocked: boolean;
  opened: boolean;
  entry?: AdventEntry;
}

export interface BerlinDateParts {
  year: number;
  month: number;
  day: number;
  dateKey: string;
}

export function normalizePreviewDay(raw: unknown): number | null {
  if (raw === null || raw === undefined || raw === "") return null;
  const parsed = typeof raw === "number" ? raw : Number(String(raw).trim());
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 27) return null;
  return parsed;
}

function getEnvPreviewDay(): number | null {
  return normalizePreviewDay(process.env.NEXT_PUBLIC_CHRISTMAS_PREVIEW_DAY);
}

/**
 * Resolves the current calendar date in `Europe/Berlin` so doors unlock
 * reliably at midnight German time regardless of UTC server clocks.
 */
export function getBerlinDateParts(
  now: Date = new Date(),
  previewDayOverride?: number | null
): BerlinDateParts {
  const formatted = new Intl.DateTimeFormat("en-CA", {
    timeZone: BERLIN_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);

  const [yStr, mStr, dStr] = formatted.split("-");
  const berlinYear = Number(yStr) || now.getUTCFullYear();
  const berlinMonth = Number(mStr) || now.getUTCMonth() + 1;
  const berlinDay = Number(dStr) || now.getUTCDate();

  const override = normalizePreviewDay(previewDayOverride) ?? getEnvPreviewDay();
  if (override !== null) {
    return {
      year: berlinYear,
      month: 12,
      day: override,
      dateKey: `${berlinYear}-12-${String(override).padStart(2, "0")}`,
    };
  }

  return {
    year: berlinYear,
    month: berlinMonth,
    day: berlinDay,
    dateKey: formatted,
  };
}

/**
 * Active from December 1 through December 27 (Europe/Berlin) so doors
 * remain accessible during the Christmas holidays.
 */
export function isChristmasSeason(
  now: Date = new Date(),
  previewDayOverride?: number | null
): boolean {
  const { month, day } = getBerlinDateParts(now, previewDayOverride);
  return month === 12 && day >= 1 && day <= 27;
}

/**
 * Daily reminder popup runs from December 1 through December 24 (Europe/Berlin).
 */
export function isAdventPopupSeason(
  now: Date = new Date(),
  previewDayOverride?: number | null
): boolean {
  const { month, day } = getBerlinDateParts(now, previewDayOverride);
  return month === 12 && day >= 1 && day <= 24;
}

/**
 * Highest unlocked door number (1..24) in December, or 0 outside December.
 */
export function getUnlockedMaxDay(
  now: Date = new Date(),
  previewDayOverride?: number | null
): number {
  const { month, day } = getBerlinDateParts(now, previewDayOverride);
  if (month !== 12 || day < 1) return 0;
  return Math.min(day, 24);
}

export const ADVENT_ENTRIES: AdventEntry[] = [
  {
    day: 1,
    kind: "movie",
    icon: "💌",
    motifKey: "love_actually",
    motifLabel: "Tafelkarten & Liebe",
    tmdbId: 508,
    mediaType: "movie",
    title: "Tatsächlich... Liebe",
    originalTitle: "Love Actually",
    releaseYear: "2003",
    posterPath: "/otWR0kEEMfnBz9C0eXtG7C3R8sv.jpg",
    backdropPath: "/xUWf5xX0AnZgAnYXAMk03zTbsef.jpg",
    voteAverage: 7.1,
    genreIds: [35, 10749, 18],
    runtime: 135,
    overview:
      "In der Vorweihnachtszeit schlagen die Gefühlswellen hoch. So verspürt etwa Englands Premier eine unziemliche Zuneigung zu einer Mitarbeiterin, zwei Pornodarsteller müssen ihre Schüchternheit überwinden und ein verstörter Schriftsteller findet erst in der Ferne sein Glück. Eine junge Werberin trifft in Beziehungsdingen immer die falschen Entscheidungen, während eine frischgebackene Ehefrau die Liebe des besten Freundes ihres Mannes entfacht und ein trauriger Witwer die Liebe erst (wieder) lernen muss.",
  },
  {
    day: 2,
    kind: "series",
    icon: "☕",
    motifKey: "friends",
    motifLabel: "Central Perk & Gelber Türrahmen",
    tmdbId: 1668,
    mediaType: "tv",
    title: "Friends: Weihnachts-Specials",
    originalTitle: "Friends",
    releaseYear: "1994",
    posterPath: "/2koX1xLkpTQM4IZebYvKysFW1Nh.jpg",
    backdropPath: "/l0qVZIpXtIo7km9u5Yqh0nKPOr5.jpg",
    voteAverage: 8.4,
    genreIds: [35],
    overview:
      "Ross, Rachel, Monica, Chandler und Joey sind beste Freunde. Ob bei regelmäßigen Treffen im Café Central Perk oder in der WG mit den lilafarbenen Wänden, gemeinsam wird getratscht, gestritten und gelacht.",
    episodes: [
      { code: "S02E09", title: "Heiße Weihnacht (The One with Phoebe's Dad)" },
      { code: "S03E10", title: "Knabbereien (The One Where Rachel Quits)" },
      { code: "S04E10", title: "Das Mädchen aus Poughkeepsie (The One with the Girl from Poughkeepsie)" },
      { code: "S05E10", title: "Die unpassende Schwester (The One with the Inappropriate Sister)" },
      { code: "S06E10", title: "Die Routine (The One with the Routine)" },
      { code: "S07E10", title: "Das Weihnachtsgürteltier (The One with the Holiday Armadillo)" },
      { code: "S08E11", title: "Ross' Schritt nach vorn (The One with Ross's Step Forward)" },
      { code: "S09E10", title: "Chandlers Fest (The One with Christmas in Tulsa)" },
    ],
  },
  {
    day: 3,
    kind: "movie",
    icon: "🚂",
    motifKey: "polar_express",
    motifLabel: "Goldene Schlittenglocke",
    tmdbId: 5255,
    mediaType: "movie",
    title: "Der Polarexpress",
    originalTitle: "The Polar Express",
    releaseYear: "2004",
    posterPath: "/gsnz0fdtvU29HV2T0Ab0dtuj9rh.jpg",
    backdropPath: "/jtOvTVlkF8TlaOq94oNXRc9u2yp.jpg",
    voteAverage: 6.7,
    genreIds: [12, 16, 10751, 14],
    runtime: 100,
    overview:
      "An einem verschneiten Weihnachtsabend liegt ein kleiner Junge aufgeregt und hellwach in seinem Bett. Fünf Minuten vor Mitternacht hält ein glänzender schwarzer Eisenbahnzug vor seinem Haus – der Polarexpress auf dem Weg zum Nordpol!",
  },
  {
    day: 4,
    kind: "movie",
    icon: "🧝",
    motifKey: "elf",
    motifLabel: "Elfenmütze & Ahornsirup",
    tmdbId: 10719,
    mediaType: "movie",
    title: "Buddy - Der Weihnachtself",
    originalTitle: "Elf",
    releaseYear: "2003",
    posterPath: "/jgUypPfILwbEHQIBCNhGkJRLX3G.jpg",
    backdropPath: "/5nhp41gx49vXjwXuDXJwQrRFsng.jpg",
    voteAverage: 6.7,
    genreIds: [35, 10751, 14],
    runtime: 97,
    overview:
      "Einst landete das Waisenkind Buddy zufällig im Geschenksack des Weihnachtsmanns und wurde am Nordpol zum Elfen ausgebildet. Da er dreimal so groß wie alle anderen Elfen ist, macht er sich in New York auf die Suche nach seiner wahren Familie.",
  },
  {
    day: 5,
    kind: "movie",
    icon: "📮",
    motifKey: "klaus",
    motifLabel: "Nordpol-Post & Schlitten",
    tmdbId: 508965,
    mediaType: "movie",
    title: "Klaus",
    originalTitle: "Klaus",
    releaseYear: "2019",
    posterPath: "/1CmfbD7Ea7IooVhe3Rlk3PukIbc.jpg",
    backdropPath: "/cYQvXNPZLow73lhspVQ7CYlT3Mi.jpg",
    voteAverage: 8.2,
    genreIds: [16, 10751, 35],
    runtime: 98,
    overview:
      "Ein eigennütziger Postbote und ein eigenbrötlerischer Spielzeugmacher freunden sich an und bescheren einem kalten, dunklen Dorf die Freude, die es so bitter nötig hat.",
  },
  {
    day: 6,
    kind: "movie",
    icon: "🏠",
    motifKey: "home_alone",
    motifLabel: "Farbeimer & Einbrecher-Falle",
    tmdbId: 771,
    mediaType: "movie",
    title: "Kevin - Allein zu Haus",
    originalTitle: "Home Alone",
    releaseYear: "1990",
    posterPath: "/8PuMnVXP1l0mDh5b7CeHESodMjT.jpg",
    backdropPath: "/ih2xVgeMS8R5WUetYE8Mr9hVTlB.jpg",
    voteAverage: 7.5,
    genreIds: [35, 10751],
    runtime: 103,
    overview:
      "Irgendwo über dem Atlantik stellt Familie McCallister fest, dass sie Kevin, den jüngsten Sohn der Familie, zu Hause vergessen hat. Der muss nun allein klarkommen und das Haus gegen zwei tollpatschige Einbrecher verteidigen.",
  },
  {
    day: 7,
    kind: "special",
    icon: "🚀",
    motifKey: "guardians",
    motifLabel: "Awesome Mix Vol. Holiday",
    tmdbId: 774752,
    mediaType: "movie",
    title: "The Guardians of the Galaxy Holiday Special",
    originalTitle: "The Guardians of the Galaxy Holiday Special",
    releaseYear: "2022",
    posterPath: "/i2eCryA93yXGLtXoZY6I30qNQEj.jpg",
    backdropPath: "/rfnmMYuZ6EKOBvQLp2wqP21v7sI.jpg",
    voteAverage: 7.1,
    genreIds: [35, 878, 12],
    runtime: 45,
    specialDetails: "TV-Special (ca. 42 Min.)",
    overview:
      "Die Guardians, die es sich zur Aufgabe gemacht haben, Weihnachten für Peter Quill unvergesslich zu machen, begeben sich auf die Erde auf der Suche nach dem perfekten Geschenk.",
  },
  {
    day: 8,
    kind: "movie",
    icon: "💡",
    motifKey: "christmas_vacation",
    motifLabel: "25.000 Lichterketten",
    tmdbId: 5825,
    mediaType: "movie",
    title: "Schöne Bescherung",
    originalTitle: "National Lampoon's Christmas Vacation",
    releaseYear: "1989",
    posterPath: "/bj6bE4O4GpEJCBPBod2LwCzuXZj.jpg",
    backdropPath: "/klH8ti8LUaEhktnjdHb1RW8Yq6w.jpg",
    voteAverage: 7.2,
    genreIds: [35],
    runtime: 97,
    overview:
      "Clark Griswold möchte ein paar besinnliche Feiertage mit seiner Familie verbringen. Doch zwischen Lichterketten-Chaos, Verwandtschaftsbesuch und Cousin Eddie bleibt von der stillen Nacht nicht viel übrig.",
  },
  {
    day: 9,
    kind: "series",
    icon: "☂️",
    motifKey: "himym",
    motifLabel: "Blue French Horn & Gelber Schirm",
    tmdbId: 1100,
    mediaType: "tv",
    title: "How I Met Your Mother: Weihnachts-Specials",
    originalTitle: "How I Met Your Mother",
    releaseYear: "2005",
    posterPath: "/b34jPzmB0wZy7EjUZoleXOl2RRI.jpg",
    backdropPath: "/3f8aW6vcYRP6mTZdgXm83BiuB9t.jpg",
    voteAverage: 8.1,
    genreIds: [35],
    overview:
      "Ted Mosby erzählt seinen Kindern die ganze Geschichte seines Lebens in New York – inklusive legendärer Weihnachtsfolgen mit Marshall, Lily, Robin und Barney.",
    episodes: [
      { code: "S02E11", title: "Wie Lily Weihnachten gestohlen hat (How Lily Stole Christmas)" },
      { code: "S04E11", title: "Little Minnesota" },
      { code: "S06E12", title: "Falsch positiv (False Positive)" },
      { code: "S07E12", title: "Sinfonie der Erleuchtung (Symphony of Illumination)" },
      { code: "S08E10", title: "Die Über-Korrektur (The Over-Correction)" },
      { code: "S08E11 & E12", title: "Die letzte Seite – Teil 1 & 2 (The Final Page)" },
    ],
  },
  {
    day: 10,
    kind: "movie",
    icon: "❄️",
    motifKey: "holdovers",
    motifLabel: "Schneekugel aus Neuengland",
    tmdbId: 840430,
    mediaType: "movie",
    title: "The Holdovers",
    originalTitle: "The Holdovers",
    releaseYear: "2023",
    posterPath: "/i0uysMjOyxRGS2jwI7781NeOc57.jpg",
    backdropPath: "/57fhbxl9is7W7ur5v6UuvlNsoSg.jpg",
    voteAverage: 7.6,
    genreIds: [18, 35],
    runtime: 134,
    overview:
      "In den Weihnachtsferien 1970 muss der eigenwillige Internatslehrer Paul Hunham zusammen mit dem rebellischen Schüler Angus und der Chefköchin Mary über die Feiertage im verschneiten Neuengland bleiben – drei Außenseiter werden zu einer unwahrscheinlichen Weihnachtsfamilie.",
  },
  {
    day: 11,
    kind: "series",
    icon: "📎",
    motifKey: "the_office",
    motifLabel: "World's Best Boss & Wichteln",
    tmdbId: 2316,
    mediaType: "tv",
    title: "The Office (US): Weihnachts-Specials",
    originalTitle: "The Office",
    releaseYear: "2005",
    posterPath: "/7DJKHzAi83BmQrWLrYYOqcoKfhR.jpg",
    backdropPath: "/bY2J2Jq8rSrKm5xCFtzYzqFh44o.jpg",
    voteAverage: 8.6,
    genreIds: [35],
    overview:
      "In der Papiergroßhandelsfirma Dunder Mifflin herrscht der alltägliche Bürowahnsinn – besonders wenn Michael Scott, Dwight, Jim und Pam zur Weihnachtsfeier und zum Wichteln laden.",
    episodes: [
      { code: "S02E10", title: "Weihnachtsfeier (Christmas Party)" },
      { code: "S03E10 & E11", title: "Benihana Christmas (Doppelfolge)" },
      { code: "S05E11", title: "Marokkanische Weihnachten (Moroccan Christmas)" },
      { code: "S06E13", title: "Wichteln (Secret Santa)" },
      { code: "S07E11 & E12", title: "Stilvolle Weihnachten (Classy Christmas)" },
      { code: "S08E10", title: "Weihnachtswünsche (Christmas Wishes)" },
      { code: "S09E09", title: "Dwight Christmas" },
    ],
  },
  {
    day: 12,
    kind: "movie",
    icon: "🐾",
    motifKey: "gremlins",
    motifLabel: "Nicht nach Mitternacht füttern!",
    tmdbId: 927,
    mediaType: "movie",
    title: "Gremlins - Kleine Monster",
    originalTitle: "Gremlins",
    releaseYear: "1984",
    posterPath: "/rcoBrkVnqJ4Fs3kUHc2Z9ZZuYSc.jpg",
    backdropPath: "/5UX6M0aEphiW6Xmy5rpYX75glbo.jpg",
    voteAverage: 7.1,
    genreIds: [14, 27, 35],
    runtime: 106,
    overview:
      "Halte sie von Wasser fern, halte sie von Licht fern und füttere sie niemals nach Mitternacht! Als Billy die drei Regeln für sein Weihnachtsgeschenk bricht, wird aus dem niedlichen Mogwai Gizmo ein Albtraum für eine ganze Stadt.",
  },
  {
    day: 13,
    kind: "movie",
    icon: "🏡",
    motifKey: "the_holiday",
    motifLabel: "Cottage-Haustausch",
    tmdbId: 1581,
    mediaType: "movie",
    title: "Liebe braucht keine Ferien",
    originalTitle: "The Holiday",
    releaseYear: "2006",
    posterPath: "/8gKJOyPNVJ7FAZXftdzi1OjdCKI.jpg",
    backdropPath: "/9Ebn8atCcGk5OZrx4xmoTobAxoh.jpg",
    voteAverage: 7.1,
    genreIds: [35, 10749],
    runtime: 138,
    overview:
      "Nach frischem Liebeskummer tauschen Amanda aus Los Angeles und Iris aus England über Weihnachten spontan ihre Häuser – und finden auf der jeweils anderen Seite des Atlantiks unverhofft neues Glück.",
  },
  {
    day: 14,
    kind: "movie",
    icon: "💚",
    motifKey: "grinch",
    motifLabel: "Grinch-Herz (+3 Größen)",
    tmdbId: 360920,
    mediaType: "movie",
    title: "Der Grinch",
    originalTitle: "The Grinch",
    releaseYear: "2018",
    posterPath: "/xN6WCc5LXHSZKDRtXp4Ue2BqktE.jpg",
    backdropPath: "/5lWIYxYEqWi8j3ZloxXntw3ImBo.jpg",
    voteAverage: 6.9,
    genreIds: [16, 35, 10751, 14],
    runtime: 82,
    overview:
      "Hoch über dem fröhlichen Dörfchen Whoville lebt der brummige Grinch mit seinem treuen Hund Max. Weil er die ausgelassene Weihnachtsstimmung nicht mehr erträgt, fasst er einen Plan: Er will Weihnachten stehlen.",
  },
  {
    day: 15,
    kind: "movie",
    icon: "🔨",
    motifKey: "violent_night",
    motifLabel: "Santas Vorschlaghammer",
    tmdbId: 899112,
    mediaType: "movie",
    title: "Violent Night",
    originalTitle: "Violent Night",
    releaseYear: "2022",
    posterPath: "/dytNPiQyaL1hOk7CNqYLI6aOK3X.jpg",
    backdropPath: "/sBOenwOZGRN5nZZGw4TxwtnfrEf.jpg",
    voteAverage: 7.2,
    genreIds: [28, 35],
    runtime: 112,
    overview:
      "Als an Heiligabend schwerbewaffnete Söldner eine wohlhabende Familie als Geiseln nehmen, haben sie nicht mit dem einen Überraschungsgast gerechnet: Der echte Weihnachtsmann greift ein.",
  },
  {
    day: 16,
    kind: "series",
    icon: "🚔",
    motifKey: "b99",
    motifLabel: "99. Revier & Yippie Kayak",
    tmdbId: 48891,
    mediaType: "tv",
    title: "Brooklyn Nine-Nine: Weihnachts-Specials",
    originalTitle: "Brooklyn Nine-Nine",
    releaseYear: "2013",
    posterPath: "/mpjlDzVjp7oyHUe2LaF9ltKe6f1.jpg",
    backdropPath: "/9AeiA1XtP5sel2tAf9LaGeUjhDb.jpg",
    voteAverage: 8.2,
    genreIds: [35, 80],
    overview:
      "Jake Peralta, Captain Holt und das Team des 99. Reviers in Brooklyn – jedes Jahr voller Chaos, Wichteln und legendärer Actionfilm-Hommagen.",
    episodes: [
      { code: "S01E11", title: "Weihnachten (Christmas)" },
      { code: "S02E10", title: "Der Pontiac-Bandit kehrt zurück (The Pontiac Bandit Returns)" },
      { code: "S03E10", title: "Yippie Kayak (Stirb-langsam-Parodie)" },
      { code: "S04E10", title: "Captain Latvia" },
      { code: "S05E10", title: "Spieleabend (Game Night – inkl. Wichteln)" },
    ],
  },
  {
    day: 17,
    kind: "movie",
    icon: "🔔",
    motifKey: "single_bells",
    motifLabel: "Weihnachtsglocke & Familientrubel",
    tmdbId: 64058,
    mediaType: "movie",
    title: "Single Bells",
    originalTitle: "Single Bells",
    releaseYear: "1997",
    posterPath: "/6TrNctuTqD3GE8NvyQu7rzB4gaH.jpg",
    backdropPath: "/olXfr1I7Ryzu02GA0Gml7sGKYam.jpg",
    voteAverage: 7.3,
    genreIds: [35, 10770],
    runtime: 90,
    overview:
      "Eigentlich wollten Kati und Jonas vor dem Weihnachtstrubel nach Mauritius fliehen. Doch plötzlich lädt sich Kati allein bei ihrer Schwester ein – wo zwischen zwei Schwiegermüttern, Ehemann Joe und den Kindern schnell heftige Turbulenzen unterm Baum entstehen.",
  },
  {
    day: 18,
    kind: "movie",
    icon: "🛷",
    motifKey: "red_one",
    motifLabel: "Codename: Red One · Nordpol-Einsatz",
    tmdbId: 845781,
    mediaType: "movie",
    title: "Red One - Alarmstufe Weihnachten",
    originalTitle: "Red One",
    releaseYear: "2024",
    posterPath: "/ezZOzHzJhuosyeg1xV0VwJyMekJ.jpg",
    backdropPath: "/rOmUuQEZfPXglwFs5ELLLUDKodL.jpg",
    voteAverage: 6.9,
    genreIds: [28, 12, 35, 14],
    runtime: 124,
    overview:
      "Nachdem der Weihnachtsmann – Codename: RED ONE – entführt wurde, muss sich der Sicherheitschef des Nordpols mit dem berüchtigtsten Kopfgeldjäger der Welt in einer actiongeladenen Mission zusammenschließen, um Weihnachten zu retten.",
  },
  {
    day: 19,
    kind: "movie",
    icon: "🗽",
    motifKey: "home_alone_2",
    motifLabel: "New York & Plaza Hotel",
    tmdbId: 772,
    mediaType: "movie",
    title: "Kevin - Allein in New York",
    originalTitle: "Home Alone 2: Lost in New York",
    releaseYear: "1992",
    posterPath: "/y9smOLUhE5JOBjbmnESm6orPrf5.jpg",
    backdropPath: "/8fnYJPoXxwAN4valDLgz2whMGTH.jpg",
    voteAverage: 6.8,
    genreIds: [35, 10751, 12],
    runtime: 120,
    overview:
      "Diesmal fliegt die Familie McCallister nach Florida – nur Kevin steigt am Flughafen aus Versehen in den Flieger nach New York. Dort trifft er prompt wieder auf die „feuchten Banditen“.",
  },
  {
    day: 20,
    kind: "movie",
    icon: "👑",
    motifKey: "night_before",
    motifLabel: "Heiligabend-Krone",
    tmdbId: 296100,
    mediaType: "movie",
    title: "Die Highligen drei Könige",
    originalTitle: "The Night Before",
    releaseYear: "2015",
    posterPath: "/qq1nXeSbR0XjArSNdgJQz04nP5O.jpg",
    backdropPath: "/eSZSS4TJ5W67OQp77AEx3T00DYn.jpg",
    voteAverage: 6.1,
    genreIds: [35, 12, 14],
    runtime: 101,
    overview:
      "Drei langjährige Freunde wollen an Heiligabend ein letztes Mal gemeinsam um die Häuser ziehen und den legendären Nutcracka Ball finden – bevor das Erwachsenenleben sie endgültig einholt.",
  },
  {
    day: 21,
    kind: "movie",
    icon: "🎅",
    motifKey: "bad_santa",
    motifLabel: "Schiefe Weihnachtsmütze",
    tmdbId: 10147,
    mediaType: "movie",
    title: "Bad Santa",
    originalTitle: "Bad Santa",
    releaseYear: "2003",
    posterPath: "/jV3zCJQ4wmzZBZgcN72AzgYhKTN.jpg",
    backdropPath: "/tbmNzJIc7R1MuEweCOThpTzglyx.jpg",
    voteAverage: 6.6,
    genreIds: [18, 35, 80],
    runtime: 91,
    overview:
      "Willie T. Stokes arbeitet als Kaufhaus-Weihnachtsmann nur aus einem Grund: Um an Heiligabend mit seinem Komplizen Marcus den Tresor auszuräumen. Doch ein hartnäckiger Junge bringt seinen Plan gehörig ins Wanken.",
  },
  {
    day: 22,
    kind: "special",
    icon: "📺",
    motifKey: "hoppenstedts",
    motifLabel: "Früher war mehr Lametta!",
    tmdbId: 928472,
    mediaType: "movie",
    title: "Weihnachten bei den Hoppenstedts",
    originalTitle: "Weihnachten bei Hoppenstedts",
    releaseYear: "1997",
    posterPath: "/vvD8OAgR9SDafSmJO1XBam0LKKr.jpg",
    backdropPath: "/zEpXQKsUj3KkM0H9l9z1CirvD6D.jpg",
    voteAverage: 8.2,
    genreIds: [35, 10751],
    runtime: 37,
    specialDetails: "TV-Sketch / Klassiker (Folge 14 der Loriot-Reihe, ca. 25 Min.)",
    overview:
      "Jahr für Jahr feiern Millionen Fernsehzuschauer Weihnachten bei Hoppenstedts: mit dem Spiel „Wir bauen uns ein Atomkraftwerk“, dem Adventsgedicht von Dickie und Opa Hoppenstedts unvergesslicher Erkenntnis: „Früher war mehr Lametta!“",
  },
  {
    day: 23,
    kind: "movie",
    icon: "🎭",
    motifKey: "muppets",
    motifLabel: "Zylinder & Weihnachtskerze",
    tmdbId: 10437,
    mediaType: "movie",
    title: "Die Muppets Weihnachtsgeschichte",
    originalTitle: "The Muppet Christmas Carol",
    releaseYear: "1992",
    posterPath: "/7dcMDkenpMV0FM4jOOoKNfftpHg.jpg",
    backdropPath: "/vB72692xGSputU8Dv4pvZNrdUf5.jpg",
    voteAverage: 7.5,
    genreIds: [10402, 35, 10751, 14, 18],
    runtime: 85,
    overview:
      "Der kaltherzige Geizkragen Ebenezer Scrooge hält Weihnachten für reinen „Humbug“ – bis ihm in der Heiligen Nacht die Geister der Weihnacht mit viel Musik und den Muppets die Augen öffnen.",
  },
  {
    day: 24,
    kind: "movie",
    icon: "🏢",
    motifKey: "die_hard",
    motifLabel: "Nakatomi Plaza · Yippie-Ya-Yay!",
    tmdbId: 562,
    mediaType: "movie",
    title: "Stirb langsam",
    originalTitle: "Die Hard",
    releaseYear: "1988",
    posterPath: "/bEra6hps6fBk7Uq4hE6CioIhKIT.jpg",
    backdropPath: "/bvk2AAH64lP2YZs02Q3jskfHT8j.jpg",
    voteAverage: 7.8,
    genreIds: [28, 53],
    runtime: 131,
    overview:
      "Eigentlich will der New Yorker Polizist John McClane an Heiligabend nur seine Familie in Los Angeles besuchen. Doch als Terroristen das Nakatomi Plaza stürmen, muss er barfuß und allein die Geiseln retten.",
  },
];

export function getAdventEntryByDay(day: number): AdventEntry | undefined {
  return ADVENT_ENTRIES.find((entry) => entry.day === day);
}

export function toMediaItem(entry: AdventEntry): MediaItem {
  return {
    id: entry.tmdbId,
    mediaType: entry.mediaType,
    title: entry.title,
    originalTitle: entry.originalTitle,
    overview: entry.overview,
    posterPath: entry.posterPath,
    backdropPath: entry.backdropPath,
    releaseYear: entry.releaseYear,
    voteAverage: entry.voteAverage,
    genreIds: entry.genreIds,
  };
}

export function getChristmasDiscoveryPool(now: Date = new Date()): MediaItem[] {
  const maxDay = getUnlockedMaxDay(now);
  const unlockedAdventItems = ADVENT_ENTRIES.filter((entry) => entry.day <= maxDay).map(toMediaItem);
  return [...EXTRA_CHRISTMAS_CATALOG, ...unlockedAdventItems];
}

export function getFeaturedChristmasMovies(now: Date = new Date()): MediaItem[] {
  return getChristmasDiscoveryPool(now).filter(
    (item) => item.mediaType === "movie" && Boolean(item.backdropPath)
  );
}

export function getGuestAdventStorageKey(year: number): string {
  return `cinecircle_advent_opened_${year}`;
}

export function readGuestOpenedDays(year: number): number[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(getGuestAdventStorageKey(year));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((d) => Number.isInteger(d) && d >= 1 && d <= 24);
  } catch {
    return [];
  }
}
