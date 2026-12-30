"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  CollectionUniverse,
  CustomCollectionUniverse,
  CollectionMovie,
  OFFICIAL_CATEGORY_META,
  customCollectionToUniverse,
  mergeCollectionWithAdditions,
  normalizeOfficialCategory,
} from "@/lib/collections";
import type { AppCustomCollection } from "@/lib/store";
import { isSessionAdmin } from "@/lib/constants";
import { isCurrentUserMatch } from "@/lib/auth-match";
import { useMedia } from "@/components/MediaContext";
import { CustomCollectionModal } from "@/components/CustomCollectionModal";
import {
  OfficialPromoteButtons,
  useOfficialPromote,
} from "@/components/OfficialPromoteButtons";
import { useSession } from "next-auth/react";
import {
  Layers,
  Film,
  Search,
  CheckCircle2,
  ChevronRight,
  TrendingUp,
  Plus,
  Users,
  Heart,
  MessageSquare,
  Lock,
  Globe,
  Clock,
  ShieldCheck,
  Check,
  X,
  Edit3,
  Award,
  Clapperboard,
  Trophy,
} from "lucide-react";

interface CollectionsClientProps {
  collections: CollectionUniverse[];
}

function CollectionPosterStrip({
  movies,
  watchedIds,
}: {
  movies: CollectionMovie[];
  watchedIds: Set<number>;
}) {
  return (
    <div className="flex items-center gap-2 pt-1">
      {movies.slice(0, 5).map((m) => (
        <div
          key={`${m.mediaType || "movie"}_${m.id}`}
          className="w-10 h-14 rounded-lg overflow-hidden bg-muted border border-border relative flex-shrink-0"
        >
          {m.posterPath ? (
            <Image
              src={`https://image.tmdb.org/t/p/w154${m.posterPath}`}
              alt={m.title}
              fill
              sizes="40px"
              className="object-cover"
            />
          ) : (
            <div className="w-full h-full bg-muted flex items-center justify-center text-muted-foreground">
              <Film className="w-3.5 h-3.5" aria-hidden="true" />
            </div>
          )}
          {watchedIds.has(m.id) && (
            <div className="absolute inset-0 bg-emerald-600/45 flex items-center justify-center">
              <CheckCircle2 className="w-3.5 h-3.5 text-white fill-emerald-600" aria-hidden="true" />
            </div>
          )}
        </div>
      ))}
      {movies.length > 5 && (
        <div className="w-8 h-14 rounded-lg bg-muted border border-border flex items-center justify-center text-[11px] font-bold text-muted-foreground tabular-nums">
          +{movies.length - 5}
        </div>
      )}
    </div>
  );
}

function CollectionProgressMeter({
  watched,
  total,
  completeLabel,
}: {
  watched: number;
  total: number;
  completeLabel: string;
}) {
  const percent = total > 0 ? Math.round((watched / total) * 100) : 0;
  const isComplete = total > 0 && percent === 100;

  return (
    <div className="pt-3 border-t border-border">
      <div className="flex items-center justify-between text-xs mb-1.5 font-medium tabular-nums">
        <span className="text-muted-foreground flex items-center gap-1.5">
          {isComplete ? (
            <Trophy className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="w-3.5 h-3.5 text-primary-text" aria-hidden="true" />
          )}
          <span
            className={
              isComplete
                ? "text-emerald-700 dark:text-emerald-400 font-bold"
                : "text-foreground"
            }
          >
            {isComplete ? completeLabel : `${watched} von ${total} gesehen`}
          </span>
        </span>
        <span
          className={`font-bold text-xs tabular-nums ${
            isComplete
              ? "text-emerald-700 dark:text-emerald-400"
              : percent > 0
              ? "text-primary-text"
              : "text-muted-foreground"
          }`}
        >
          {percent}%
        </span>
      </div>

      <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${
            isComplete
              ? "bg-emerald-600 dark:bg-emerald-500"
              : percent > 0
              ? "bg-primary"
              : "bg-transparent"
          }`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}

export function CollectionsClient({ collections }: CollectionsClientProps) {
  const {
    communityData,
    customCollections,
    officialCollectionAdditions,
    upvoteCustomCollection,
    approveCustomCollection,
    showToast,
  } = useMedia();
  const { data: session } = useSession();
  const { promotingId, handlePromote } = useOfficialPromote();

  const [selectedCategory, setSelectedCategory] = useState<
    "all" | "franchise" | "director" | "friends"
  >("all");
  const [friendSubFilter, setFriendSubFilter] = useState<"ALL" | "MINE" | "SHARED">("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [isCreatorOpen, setIsCreatorOpen] = useState(false);
  const [editingCustomCol, setEditingCustomCol] = useState<AppCustomCollection | null>(null);

  const myId = (session?.user as { id?: string } | undefined)?.id;
  const myName = session?.user?.name;
  const isAdmin = isSessionAdmin(session);
  const currentUser = useMemo(() => ({ userId: myId, name: myName }), [myId, myName]);

  const allOfficialCollections: CustomCollectionUniverse[] = useMemo(() => {
    const mergedStatic: CustomCollectionUniverse[] = collections.map((c) =>
      mergeCollectionWithAdditions(c, officialCollectionAdditions[c.id])
    );

    const promotedCustom: CustomCollectionUniverse[] = customCollections
      .filter(
        (c) =>
          c.visibility === "PUBLIC" &&
          c.approvalStatus === "APPROVED" &&
          normalizeOfficialCategory(c.officialCategory) !== null
      )
      .map(customCollectionToUniverse);

    return [...mergedStatic, ...promotedCustom];
  }, [collections, officialCollectionAdditions, customCollections]);

  const myWatchedIds = useMemo(() => {
    const set = new Set<number>();
    communityData.mediaStatuses.forEach((m) => {
      if (
        m.status === "WATCHED" &&
        isCurrentUserMatch(currentUser, { userId: m.userId, userName: m.userName })
      ) {
        set.add(m.tmdbId);
      }
    });
    return set;
  }, [communityData.mediaStatuses, currentUser]);

  const overallStats = useMemo(() => {
    const allUniqueMovieIds = new Set<number>();
    allOfficialCollections.forEach((c) => c.movies.forEach((m) => allUniqueMovieIds.add(m.id)));

    let watchedTotal = 0;
    allUniqueMovieIds.forEach((id) => {
      if (myWatchedIds.has(id)) watchedTotal++;
    });

    const percent =
      allUniqueMovieIds.size > 0
        ? Math.round((watchedTotal / allUniqueMovieIds.size) * 100)
        : 0;
    return {
      totalMovies: allUniqueMovieIds.size,
      watchedMovies: watchedTotal,
      percent,
    };
  }, [allOfficialCollections, myWatchedIds]);

  const franchiseCount = useMemo(
    () => allOfficialCollections.filter((c) => c.category === "franchise").length,
    [allOfficialCollections]
  );
  const directorCount = useMemo(
    () => allOfficialCollections.filter((c) => c.category === "director").length,
    [allOfficialCollections]
  );

  const filteredCollections = useMemo(() => {
    if (selectedCategory === "friends") return [];
    return allOfficialCollections.filter((col) => {
      if (selectedCategory !== "all" && col.category !== selectedCategory) {
        return false;
      }
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        return (
          col.name.toLowerCase().includes(query) ||
          col.description.toLowerCase().includes(query) ||
          Boolean(col.ownerName?.toLowerCase().includes(query)) ||
          col.movies.some((m) => m.title.toLowerCase().includes(query))
        );
      }
      return true;
    });
  }, [allOfficialCollections, selectedCategory, searchQuery]);

  const pendingApprovalCollections = useMemo(() => {
    if (!isAdmin) return [];
    return customCollections.filter(
      (c) => c.visibility === "PUBLIC" && c.approvalStatus === "PENDING"
    );
  }, [customCollections, isAdmin]);

  const filteredCustomCollections = useMemo(() => {
    return customCollections.filter((col) => {
      const isMine = isCurrentUserMatch(currentUser, {
        userId: col.ownerId,
        userName: col.ownerName,
      });

      if (friendSubFilter === "MINE" && !isMine) return false;
      if (friendSubFilter === "SHARED" && isMine) return false;

      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        return (
          col.name.toLowerCase().includes(query) ||
          col.description.toLowerCase().includes(query) ||
          col.ownerName.toLowerCase().includes(query) ||
          col.movies.some((m) => m.title.toLowerCase().includes(query))
        );
      }
      return true;
    });
  }, [customCollections, friendSubFilter, searchQuery, currentUser]);

  const handleOpenCreate = () => {
    if (!session) {
      showToast("Bitte logge dich ein, um eigene Kollektionen zu erstellen.", {
        type: "info",
        actionLabel: "Einloggen",
        actionHref: "/login",
      });
      return;
    }
    setEditingCustomCol(null);
    setIsCreatorOpen(true);
  };

  return (
    <div className="min-h-screen bg-background text-foreground pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-20">
      {/* Editorial Header */}
      <div className="border-b border-border bg-card/60 py-8 sm:py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.18em] text-primary-text">
                <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Kino-Universen &amp; Freunde-Kollektionen</span>
              </p>
              <h1 className="text-3xl sm:text-5xl font-black text-foreground tracking-tight">
                Kollektionen &amp; Universen
              </h1>
              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                Entdecke große Film-Sagas, Regisseur-Werkschauen oder erstelle und teile deine eigenen kuratierten Listen mit Freunden.
              </p>
            </div>

            {/* Primary CTA & Overall Progress */}
            <div className="flex flex-col sm:flex-row md:flex-col items-stretch sm:items-center md:items-end gap-3 w-full md:w-auto">
              <button
                type="button"
                onClick={handleOpenCreate}
                className="min-h-[44px] sm:min-h-0 flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground font-bold text-xs sm:text-sm shadow-xs transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
                <span>Eigene Kollektion erstellen</span>
              </button>

              <div className="p-4 rounded-2xl bg-card border border-border w-full md:w-auto md:flex-shrink-0 md:min-w-[280px] space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-foreground flex items-center gap-1.5">
                    <TrendingUp className="w-4 h-4 text-primary-text" aria-hidden="true" />
                    <span>Dein Universen-Fortschritt</span>
                  </span>
                  <span className="font-black text-primary-text text-sm tabular-nums">
                    {overallStats.percent}%
                  </span>
                </div>
                <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary rounded-full transition-all duration-700"
                    style={{ width: `${Math.min(100, Math.max(0, overallStats.percent))}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-muted-foreground font-medium tabular-nums">
                  <span>
                    {overallStats.watchedMovies} von {overallStats.totalMovies} Filmen gesehen
                  </span>
                  <span>{allOfficialCollections.length} Offizielle</span>
                </div>
              </div>
            </div>
          </div>

          {/* Filter Tabs and Live Search */}
          <div className="mt-7 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label="Kollektions-Kategorien"
              className="flex items-center gap-1 bg-muted p-1 rounded-xl border border-border overflow-x-auto scrollbar-none scroll-fade-x max-w-full"
            >
              {(
                [
                  {
                    id: "all" as const,
                    label: `Offizielle (${allOfficialCollections.length})`,
                    icon: Award,
                  },
                  {
                    id: "franchise" as const,
                    label: `Filmreihen (${franchiseCount})`,
                    icon: Layers,
                  },
                  {
                    id: "director" as const,
                    label: `Regisseure (${directorCount})`,
                    icon: Clapperboard,
                  },
                  {
                    id: "friends" as const,
                    label: `Freunde & Mir (${customCollections.length})`,
                    icon: Users,
                  },
                ]
              ).map((tab) => {
                const Icon = tab.icon;
                const active = selectedCategory === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedCategory(tab.id)}
                    className={`min-h-[44px] sm:min-h-0 px-3.5 py-2 rounded-lg text-xs font-bold transition whitespace-nowrap flex items-center gap-1.5 flex-shrink-0 cursor-pointer tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                      active
                        ? "bg-primary text-primary-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground hover:bg-card/80"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{tab.label}</span>
                    {tab.id === "friends" && pendingApprovalCollections.length > 0 && (
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[10px] font-black leading-none ${
                          active
                            ? "bg-primary-foreground/20 text-primary-foreground"
                            : "bg-rose-600 text-white"
                        }`}
                      >
                        {pendingApprovalCollections.length} neu
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="relative w-full lg:w-auto lg:min-w-[280px]">
              <Search
                className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Kollektionen durchsuchen"
                placeholder={
                  selectedCategory === "friends"
                    ? "Freunde-Kollektion, Ersteller oder Film suchen..."
                    : "Kollektion oder Film suchen..."
                }
                className="w-full min-h-[44px] sm:min-h-0 bg-input border border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:border-primary rounded-xl pl-9 pr-9 py-2 text-xs sm:text-sm text-foreground placeholder:text-muted-foreground transition"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Suche leeren"
                  className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 sm:p-1.5 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 space-y-8">
        {/* Admin Approval Queue */}
        {isAdmin && pendingApprovalCollections.length > 0 && (
          <section className="p-5 sm:p-6 rounded-2xl bg-card border border-primary/40 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-border">
              <div className="flex items-center gap-2 text-primary-text">
                <ShieldCheck className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
                <h2 className="text-sm sm:text-base font-black text-foreground tabular-nums">
                  Admin-Freigabe: Öffentliche Kollektionen warten auf Prüfung ({pendingApprovalCollections.length})
                </h2>
              </div>
              <span className="text-xs text-muted-foreground">
                Prüfe kurz den Inhalt vor der öffentlichen Freigabe.
              </span>
            </div>

            <div className="divide-y divide-border">
              {pendingApprovalCollections.map((pCol) => (
                <div
                  key={pCol.id}
                  className="py-4 first:pt-0 last:pb-0 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/collections/${pCol.id}`}
                        className="text-sm font-black text-foreground hover:text-primary-text transition flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
                      >
                        <span>{pCol.emoji}</span>
                        <span>{pCol.name}</span>
                      </Link>
                      <span className="text-[11px] font-semibold text-primary-text tabular-nums">
                        von @{pCol.ownerName} · {pCol.movies.length} Titel
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-2">{pCol.description}</p>
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {pCol.movies.slice(0, 6).map((m) => (
                        <span
                          key={m.id}
                          className="px-2 py-0.5 rounded bg-muted text-[10px] text-foreground font-medium"
                        >
                          {m.title}
                        </span>
                      ))}
                      {pCol.movies.length > 6 && (
                        <span className="text-[10px] text-muted-foreground self-center tabular-nums">
                          +{pCol.movies.length - 6} weitere
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                    <Link
                      href={`/collections/${pCol.id}`}
                      className="min-h-[44px] sm:min-h-0 inline-flex items-center justify-center px-3 py-2 sm:py-1.5 rounded-xl bg-muted hover:bg-secondary text-foreground text-xs font-bold border border-border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      Ansehen
                    </Link>
                    <button
                      type="button"
                      onClick={async () => {
                        await approveCustomCollection(pCol.id, "REJECTED");
                        showToast(`Öffentliche Freigabe für „${pCol.name}“ abgelehnt.`, {
                          type: "info",
                        });
                      }}
                      className="min-h-[44px] sm:min-h-0 px-3 py-2 sm:py-1.5 rounded-xl bg-card hover:bg-rose-500/10 text-rose-700 dark:text-rose-300 text-xs font-bold border border-rose-500/35 flex items-center gap-1 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Ablehnen</span>
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await approveCustomCollection(pCol.id, "APPROVED");
                        showToast(`„${pCol.name}“ ist jetzt für alle freigegeben.`, {
                          type: "success",
                        });
                      }}
                      className="min-h-[44px] sm:min-h-0 px-3 py-2 sm:py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      <Check className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
                      <span>Freigeben</span>
                    </button>
                    <OfficialPromoteButtons
                      collectionId={pCol.id}
                      promotingId={promotingId}
                      onPromote={handlePromote}
                      variant="queue"
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* TAB: VON FREUNDEN & MIR */}
        {selectedCategory === "friends" ? (
          <div className="space-y-6">
            {/* Editorial Sub-header & Sub-filter bar (no duplicate CTA) */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border">
              <div className="space-y-0.5">
                <h2 className="text-lg sm:text-xl font-black text-foreground flex items-center gap-2">
                  <Users className="w-5 h-5 text-primary-text" aria-hidden="true" />
                  <span>Kollektionen von Freunden &amp; dir</span>
                </h2>
                <p className="text-xs text-muted-foreground">
                  Entdecke kuratierte Listen deiner Freunde, like und kommentiere sie oder verwalte deine eigenen.
                </p>
              </div>

              <div className="flex items-center p-1 rounded-xl bg-muted border border-border self-start sm:self-auto">
                {(
                  [
                    { id: "ALL" as const, label: `Alle (${customCollections.length})` },
                    { id: "SHARED" as const, label: "Von Freunden" },
                    { id: "MINE" as const, label: "Meine Listen" },
                  ]
                ).map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setFriendSubFilter(sub.id)}
                    className={`min-h-[44px] sm:min-h-0 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                      friendSubFilter === sub.id
                        ? "bg-card text-foreground shadow-xs border border-border"
                        : "text-muted-foreground hover:text-foreground border border-transparent"
                    }`}
                  >
                    {sub.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredCustomCollections.length === 0 ? (
              <div className="p-10 sm:p-12 text-center rounded-2xl bg-card border border-dashed border-border space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-primary-soft border border-primary/30 text-primary-text flex items-center justify-center mx-auto">
                  <Users className="w-6 h-6" aria-hidden="true" />
                </div>
                <div className="space-y-1 max-w-md mx-auto">
                  <h3 className="text-base sm:text-lg font-black text-foreground">
                    Noch keine Freunde-Kollektionen hier
                  </h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Erstelle deine erste eigene Kollektion – privat für dich oder zum Teilen mit deinen Freunden.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleOpenCreate}
                  className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground font-bold text-xs cursor-pointer transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Erste Kollektion erstellen</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredCustomCollections.map((col) => {
                  const totalInCol = col.movies.length;
                  const watchedInCol = col.movies.filter((m) => myWatchedIds.has(m.id)).length;
                  const isMine = isCurrentUserMatch(currentUser, {
                    userId: col.ownerId,
                    userName: col.ownerName,
                  });
                  const hasUpvoted = myId ? col.upvoterIds.includes(myId) : false;

                  return (
                    <article
                      key={col.id}
                      className="group relative flex flex-col rounded-2xl overflow-hidden bg-card border border-border hover:border-primary/40 transition duration-200 shadow-xs hover:shadow-md"
                    >
                      {/* Backdrop Header */}
                      <Link
                        href={`/collections/${col.id}`}
                        className="relative h-48 w-full bg-muted overflow-hidden block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset"
                      >
                        {col.backdropPath ? (
                          <Image
                            src={`https://image.tmdb.org/t/p/w780${col.backdropPath}`}
                            alt={col.name}
                            fill
                            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                            className="object-cover group-hover:scale-105 transition duration-500 ease-out"
                          />
                        ) : (
                          <div className="w-full h-full bg-secondary flex items-center justify-center text-4xl">
                            {col.emoji}
                          </div>
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/25" />

                        {/* Visibility & Creator Badges over Dark Scrim */}
                        <div className="absolute top-3 left-3 right-20 flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold backdrop-blur-md bg-black/70 border border-white/15 text-white">
                            <span>{col.emoji}</span>
                            <span>Von @{col.ownerName}</span>
                          </span>

                          {col.visibility === "PRIVATE" && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-black/70 border border-white/15 text-white/85">
                              <Lock className="w-2.5 h-2.5" aria-hidden="true" />
                              <span>Privat</span>
                            </span>
                          )}

                          {col.visibility === "FRIENDS" && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-black/70 border border-white/15 text-white/90">
                              <Users className="w-2.5 h-2.5" aria-hidden="true" />
                              <span>
                                {col.targetType === "CUSTOM" && col.targetNames?.length
                                  ? col.targetNames.slice(0, 2).join(", ")
                                  : "Freunde"}
                              </span>
                            </span>
                          )}

                          {col.visibility === "PUBLIC" &&
                            (() => {
                              const officialCat = normalizeOfficialCategory(col.officialCategory);
                              return (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold backdrop-blur-md bg-black/75 border border-white/20 text-white">
                                  {officialCat ? (
                                    <>
                                      <Award className="w-2.5 h-2.5 text-amber-300" aria-hidden="true" />
                                      <span>{OFFICIAL_CATEGORY_META[officialCat].shortBadgeLabel}</span>
                                    </>
                                  ) : col.approvalStatus === "APPROVED" ? (
                                    <>
                                      <Globe className="w-2.5 h-2.5 text-emerald-300" aria-hidden="true" />
                                      <span>Öffentlich</span>
                                    </>
                                  ) : (
                                    <>
                                      <Clock className="w-2.5 h-2.5 text-amber-300" aria-hidden="true" />
                                      <span>Prüfung offen</span>
                                    </>
                                  )}
                                </span>
                              );
                            })()}
                        </div>

                        <div className="absolute top-3 right-3 bg-black/70 backdrop-blur-md border border-white/15 px-2.5 py-0.5 rounded-full text-[11px] font-bold text-white tabular-nums">
                          {totalInCol} Titel
                        </div>

                        <div className="absolute bottom-3 left-4 right-4">
                          <h3 className="text-lg font-black text-white tracking-tight group-hover:text-amber-300 transition leading-snug line-clamp-1">
                            {col.name}
                          </h3>
                          {col.tagline && (
                            <p className="text-xs text-white/80 font-medium truncate mt-0.5">
                              {col.tagline}
                            </p>
                          )}
                        </div>
                      </Link>

                      {/* Body Content */}
                      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                        <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                          {col.description}
                        </p>

                        <Link
                          href={`/collections/${col.id}`}
                          className="block rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                          aria-label={`Film-Vorschau von ${col.name} öffnen`}
                        >
                          <CollectionPosterStrip movies={col.movies} watchedIds={myWatchedIds} />
                        </Link>

                        <CollectionProgressMeter
                          watched={watchedInCol}
                          total={totalInCol}
                          completeLabel="Komplett gesehen"
                        />

                        {/* Social Bar */}
                        <div className="flex items-center justify-between pt-2 border-t border-border">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => upvoteCustomCollection(col.id)}
                              className={`min-h-[44px] sm:min-h-0 px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition cursor-pointer tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                                hasUpvoted
                                  ? "bg-rose-500/15 border-rose-500/40 text-rose-700 dark:text-rose-300"
                                  : "bg-muted border-border text-muted-foreground hover:text-foreground hover:border-border-strong"
                              }`}
                              title="Kollektion liken"
                              aria-label={`Kollektion liken (${col.upvoterIds.length})`}
                            >
                              <Heart
                                className={`w-3.5 h-3.5 ${hasUpvoted ? "fill-current" : ""}`}
                                aria-hidden="true"
                              />
                              <span>{col.upvoterIds.length}</span>
                            </button>

                            <Link
                              href={`/collections/${col.id}#comments`}
                              className="min-h-[44px] sm:min-h-0 px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 bg-muted border border-border text-muted-foreground hover:text-foreground hover:border-border-strong transition tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                              title="Kommentare ansehen"
                              aria-label={`Kommentare ansehen (${col.comments.length})`}
                            >
                              <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{col.comments.length}</span>
                            </Link>

                            {(isMine || isAdmin) && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingCustomCol(col);
                                  setIsCreatorOpen(true);
                                }}
                                className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 flex items-center justify-center p-2 sm:p-1.5 rounded-xl bg-muted border border-border text-muted-foreground hover:text-primary-text hover:border-primary/40 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                                title="Kollektion bearbeiten"
                                aria-label="Kollektion bearbeiten"
                              >
                                <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            )}
                          </div>

                          <Link
                            href={`/collections/${col.id}`}
                            className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1 text-xs font-bold text-primary-text hover:underline transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
                          >
                            <span>Öffnen</span>
                            <ChevronRight className="w-4 h-4" aria-hidden="true" />
                          </Link>
                        </div>

                        {isAdmin && col.visibility === "PUBLIC" && (
                          <div className="pt-2.5 border-t border-border flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-primary-text flex items-center gap-1">
                              <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                              <span>{col.officialCategory ? "Offiziell:" : "Promoten:"}</span>
                            </span>
                            <OfficialPromoteButtons
                              collectionId={col.id}
                              currentCategory={normalizeOfficialCategory(col.officialCategory)}
                              promotingId={promotingId}
                              onPromote={handlePromote}
                              variant="card"
                            />
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          /* STANDARD OFFICIAL COLLECTIONS GRID */
          <>
            {filteredCollections.length === 0 ? (
              <div className="p-12 text-center rounded-2xl bg-card border border-border text-muted-foreground space-y-1">
                <p className="text-base font-bold text-foreground">Keine Kollektion gefunden</p>
                <p className="text-xs text-muted-foreground">
                  Versuche es mit einem anderen Suchbegriff oder wechsle die Kategorie.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredCollections.map((col) => {
                  const totalInCol = col.movies.length;
                  const watchedInCol = col.movies.filter((m) => myWatchedIds.has(m.id)).length;

                  return (
                    <Link
                      key={col.id}
                      href={`/collections/${col.id}`}
                      className="group relative flex flex-col rounded-2xl overflow-hidden bg-card border border-border hover:border-primary/40 transition duration-200 shadow-xs hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      {/* Backdrop Header */}
                      <div className="relative h-48 w-full bg-muted overflow-hidden">
                        {col.backdropPath ? (
                          <Image
                            src={`https://image.tmdb.org/t/p/w780${col.backdropPath}`}
                            alt={col.name}
                            fill
                            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                            className="object-cover group-hover:scale-105 transition duration-500 ease-out"
                          />
                        ) : (
                          <div className="w-full h-full bg-secondary flex items-center justify-center text-muted-foreground">
                            <Film className="w-10 h-10" aria-hidden="true" />
                          </div>
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/25" />

                        <div className="absolute top-3 left-3 right-20 flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider backdrop-blur-md bg-black/70 border border-white/15 text-white">
                            {col.category === "franchise" ? (
                              <>
                                <Layers className="w-2.5 h-2.5 text-amber-300" aria-hidden="true" />
                                <span>Universum</span>
                              </>
                            ) : (
                              <>
                                <Clapperboard className="w-2.5 h-2.5 text-amber-300" aria-hidden="true" />
                                <span>Regisseur</span>
                              </>
                            )}
                          </span>
                          {col.isCommunityOfficial && col.ownerName && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold backdrop-blur-md bg-black/70 border border-white/15 text-white/90">
                              <span>von @{col.ownerName}</span>
                            </span>
                          )}
                        </div>

                        <div className="absolute top-3 right-3 bg-black/70 backdrop-blur-md border border-white/15 px-2.5 py-0.5 rounded-full text-[11px] font-bold text-white tabular-nums">
                          {totalInCol} Filme
                        </div>

                        <div className="absolute bottom-3 left-4 right-4">
                          <h3 className="text-lg font-black text-white tracking-tight group-hover:text-amber-300 transition leading-snug line-clamp-1">
                            {col.name}
                          </h3>
                          {col.tagline && (
                            <p className="text-xs text-white/80 font-medium truncate mt-0.5">
                              {col.tagline}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Body Content */}
                      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                        <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                          {col.description}
                        </p>

                        <CollectionPosterStrip movies={col.movies} watchedIds={myWatchedIds} />

                        <CollectionProgressMeter
                          watched={watchedInCol}
                          total={totalInCol}
                          completeLabel="Abgeschlossen"
                        />

                        <div className="flex items-center justify-between pt-1 text-xs font-semibold text-muted-foreground group-hover:text-primary-text transition">
                          <span>Kollektion ansehen</span>
                          <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition" aria-hidden="true" />
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>

      {/* Create / Edit Custom Collection Modal */}
      {isCreatorOpen && (
        <CustomCollectionModal
          isOpen={isCreatorOpen}
          onClose={() => {
            setIsCreatorOpen(false);
            setEditingCustomCol(null);
          }}
          editingCollection={editingCustomCol}
          onSuccess={() => setSelectedCategory("friends")}
        />
      )}
    </div>
  );
}
