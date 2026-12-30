"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  CollectionUniverse,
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
import { MobileFilterBar } from "@/components/MobileFilterBar";
import { CustomCollectionModal } from "@/components/CustomCollectionModal";
import { OfficialCollectionAddMovieModal } from "@/components/OfficialCollectionAddMovieModal";
import {
  OfficialPromoteButtons,
  useOfficialPromote,
} from "@/components/OfficialPromoteButtons";
import { useSession } from "next-auth/react";
import {
  ArrowLeft,
  Star,
  Check,
  Plus,
  Trophy,
  Film,
  Layers,
  Tv,
  Filter,
  Heart,
  MessageSquare,
  Send,
  Trash2,
  Edit3,
  Users,
  Lock,
  Globe,
  Clock,
  ShieldCheck,
  X,
  Award,
  TrendingUp,
} from "lucide-react";

interface CollectionDetailClientProps {
  collection: CollectionUniverse | null;
  customCollectionId?: string;
}

export function CollectionDetailClient({
  collection: staticCollection,
  customCollectionId,
}: CollectionDetailClientProps) {
  const { data: session } = useSession();
  const {
    communityData,
    customCollections,
    officialCollectionAdditions,
    updateMediaStatus,
    openMediaModal,
    openRatingModal,
    upvoteCustomCollection,
    addCustomCollectionComment,
    deleteCustomCollectionComment,
    approveCustomCollection,
    showToast,
    confirmDialog,
  } = useMedia();
  const { promotingId, handlePromote } = useOfficialPromote();

  const [filterMode, setFilterMode] = useState<"all" | "unwatched" | "watched">("all");
  const [selectedSubGroup, setSelectedSubGroup] = useState<string>("ALL");
  const [mediaTypeFilter, setMediaTypeFilter] = useState<"ALL" | "movie" | "tv">("ALL");
  const [sortBy, setSortBy] = useState<"custom_order" | "year_asc" | "rating_desc">("custom_order");
  const [commentText, setCommentText] = useState("");
  const [submittingComment, setSubmittingComment] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isAddOfficialMovieOpen, setIsAddOfficialMovieOpen] = useState(false);

  const myId = (session?.user as { id?: string } | undefined)?.id;
  const myName = session?.user?.name;
  const isAdmin = isSessionAdmin(session);
  const currentUser = useMemo(() => ({ userId: myId, name: myName }), [myId, myName]);

  const customCollection: AppCustomCollection | undefined = useMemo(() => {
    if (staticCollection) return undefined;
    return customCollections.find((c) => c.id === customCollectionId);
  }, [staticCollection, customCollections, customCollectionId]);

  const adminAddedMoviesForStatic: CollectionMovie[] = useMemo(() => {
    if (!staticCollection) return [];
    return officialCollectionAdditions[staticCollection.id] || [];
  }, [staticCollection, officialCollectionAdditions]);

  const activeCollection: CollectionUniverse | null = useMemo(() => {
    if (staticCollection) {
      return mergeCollectionWithAdditions(staticCollection, adminAddedMoviesForStatic);
    }
    return customCollection ? customCollectionToUniverse(customCollection) : null;
  }, [staticCollection, adminAddedMoviesForStatic, customCollection]);

  const myWatchedMap = useMemo(() => {
    const map = new Map<number, { rating?: number | null }>();
    communityData.mediaStatuses.forEach((m) => {
      if (
        m.status === "WATCHED" &&
        isCurrentUserMatch(currentUser, { userId: m.userId, userName: m.userName })
      ) {
        map.set(m.tmdbId, { rating: m.rating });
      }
    });
    return map;
  }, [communityData.mediaStatuses, currentUser]);

  const myWatchlistSet = useMemo(() => {
    const set = new Set<number>();
    communityData.mediaStatuses.forEach((m) => {
      if (
        m.status === "WATCHLIST" &&
        isCurrentUserMatch(currentUser, { userId: m.userId, userName: m.userName })
      ) {
        set.add(m.tmdbId);
      }
    });
    return set;
  }, [communityData.mediaStatuses, currentUser]);

  const moviesList = activeCollection?.movies || [];

  const availableSubGroups = useMemo(() => {
    const counts: Record<string, number> = {};
    moviesList.forEach((m) => {
      if (m.subGroup) {
        counts[m.subGroup] = (counts[m.subGroup] || 0) + 1;
      }
    });
    return Object.entries(counts).map(([name, count]) => ({ name, count }));
  }, [moviesList]);

  const hasTvSeries = useMemo(() => moviesList.some((m) => m.mediaType === "tv"), [moviesList]);
  const movieCount = moviesList.filter((m) => (m.mediaType || "movie") === "movie").length;
  const tvCount = moviesList.filter((m) => m.mediaType === "tv").length;

  const totalCount = moviesList.length;
  const watchedCount = moviesList.filter((m) => myWatchedMap.has(m.id)).length;
  const remainingCount = totalCount - watchedCount;
  const percent = totalCount > 0 ? Math.round((watchedCount / totalCount) * 100) : 0;
  const isComplete = totalCount > 0 && percent === 100;

  const displayedMovies = useMemo(() => {
    let list = [...moviesList];

    if (filterMode === "unwatched") {
      list = list.filter((m) => !myWatchedMap.has(m.id));
    } else if (filterMode === "watched") {
      list = list.filter((m) => myWatchedMap.has(m.id));
    }

    if (selectedSubGroup !== "ALL") {
      list = list.filter((m) => m.subGroup === selectedSubGroup);
    }

    if (mediaTypeFilter !== "ALL") {
      list = list.filter((m) => (m.mediaType || "movie") === mediaTypeFilter);
    }

    if (sortBy === "year_asc") {
      list.sort((a, b) => (parseInt(a.releaseYear) || 0) - (parseInt(b.releaseYear) || 0));
    } else if (sortBy === "rating_desc") {
      list.sort((a, b) => b.voteAverage - a.voteAverage);
    }

    return list;
  }, [moviesList, filterMode, selectedSubGroup, mediaTypeFilter, sortBy, myWatchedMap]);

  if (!activeCollection) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-card border border-border flex items-center justify-center mx-auto text-muted-foreground">
          <Layers className="w-8 h-8" aria-hidden="true" />
        </div>
        <h2 className="text-2xl font-black text-foreground">
          Kollektion wird geladen oder ist privat
        </h2>
        <p className="text-sm text-muted-foreground">
          Falls es sich um eine private oder für Freunde geteilte Kollektion handelt, logge dich bitte ein.
        </p>
        <Link
          href="/collections"
          className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground font-bold text-xs transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Zurück zu den Kollektionen</span>
        </Link>
      </div>
    );
  }

  const isCustom = Boolean(customCollection);
  const isMine =
    Boolean(customCollection) &&
    isCurrentUserMatch(currentUser, {
      userId: customCollection?.ownerId,
      userName: customCollection?.ownerName,
    });
  const hasUpvoted =
    customCollection && myId ? customCollection.upvoterIds.includes(myId) : false;

  const activeFilterCount =
    (filterMode !== "all" ? 1 : 0) +
    (selectedSubGroup !== "ALL" ? 1 : 0) +
    (mediaTypeFilter !== "ALL" ? 1 : 0) +
    (sortBy !== "custom_order" ? 1 : 0);

  const filterSummaryParts: string[] = [];
  if (filterMode === "unwatched") filterSummaryParts.push("Ungesehen");
  else if (filterMode === "watched") filterSummaryParts.push("Gesehen");
  else filterSummaryParts.push("Alle Titel");
  if (mediaTypeFilter === "movie") filterSummaryParts.push("Filme");
  else if (mediaTypeFilter === "tv") filterSummaryParts.push("Serien");
  if (selectedSubGroup !== "ALL") filterSummaryParts.push(selectedSubGroup);

  const resetFilters = () => {
    setFilterMode("all");
    setSelectedSubGroup("ALL");
    setMediaTypeFilter("ALL");
    setSortBy("custom_order");
  };

  const handleToggleWatched = (movie: CollectionMovie) => {
    if (!session) {
      showToast("Bitte logge dich ein, um Filme als gesehen zu markieren.", {
        type: "info",
        actionLabel: "Einloggen",
        actionHref: "/login",
      });
      return;
    }
    const watchedInfo = myWatchedMap.get(movie.id);
    openRatingModal({
      tmdbId: movie.id,
      mediaType: movie.mediaType || "movie",
      title: movie.title,
      posterPath: movie.posterPath,
      releaseYear: movie.releaseYear,
      currentRating: watchedInfo?.rating,
      isWatched: !!watchedInfo,
    });
  };

  const handleToggleWatchlist = async (movie: CollectionMovie) => {
    if (!session) {
      showToast("Bitte logge dich ein, um Filme auf deiner Watchlist zu speichern.", {
        type: "info",
        actionLabel: "Einloggen",
        actionHref: "/login",
      });
      return;
    }
    const isOnWatchlist = myWatchlistSet.has(movie.id);
    await updateMediaStatus({
      tmdbId: movie.id,
      mediaType: movie.mediaType || "movie",
      title: movie.title,
      posterPath: movie.posterPath,
      releaseYear: movie.releaseYear,
      status: isOnWatchlist ? "NONE" : "WATCHLIST",
    });
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customCollection || !commentText.trim() || submittingComment) return;
    if (!session) {
      showToast("Bitte logge dich ein, um zu kommentieren.", {
        type: "info",
        actionLabel: "Einloggen",
        actionHref: "/login",
      });
      return;
    }
    setSubmittingComment(true);
    await addCustomCollectionComment(customCollection.id, commentText.trim());
    setCommentText("");
    setSubmittingComment(false);
  };

  return (
    <div className="min-h-screen bg-background text-foreground pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-24">
      {/* Editorial Hero Header with Dual-Theme Backdrop Fade */}
      <div className="relative border-b border-border bg-card overflow-hidden">
        {activeCollection.backdropPath && (
          <div className="absolute inset-0 z-0 pointer-events-none">
            <Image
              src={`https://image.tmdb.org/t/p/w1280${activeCollection.backdropPath}`}
              alt=""
              fill
              priority
              className="object-cover opacity-15 dark:opacity-25 blur-[2px]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-background via-background/85 to-background/45" />
          </div>
        )}

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-8 sm:pb-10">
          {/* Top navigation & edit button */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <Link
              href="/collections"
              className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-foreground transition px-3.5 py-2 sm:py-1.5 rounded-xl bg-card/85 border border-border hover:border-border-strong backdrop-blur-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Zurück zu allen Kollektionen</span>
            </Link>

            {staticCollection && isAdmin && (
              <button
                type="button"
                onClick={() => setIsAddOfficialMovieOpen(true)}
                className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 px-3.5 py-2 sm:py-1.5 rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground text-xs font-bold transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
                <span>Film / Serie hinzufügen</span>
              </button>
            )}

            {customCollection && (isMine || isAdmin) && (
              <button
                type="button"
                onClick={() => setIsEditModalOpen(true)}
                className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 px-3.5 py-2 sm:py-1.5 rounded-xl bg-primary-soft hover:bg-primary/20 border border-primary/35 text-primary-text text-xs font-bold transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Kollektion bearbeiten</span>
              </button>
            )}
          </div>

          {/* Admin Approval Bar if Pending */}
          {customCollection &&
            isAdmin &&
            customCollection.visibility === "PUBLIC" &&
            customCollection.approvalStatus === "PENDING" && (
              <div className="mb-6 p-4 rounded-2xl bg-card border border-primary/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-xs sm:text-sm text-foreground font-bold">
                  <ShieldCheck className="w-5 h-5 text-primary-text flex-shrink-0" aria-hidden="true" />
                  <span>
                    @{customCollection.ownerName} möchte diese Kollektion öffentlich mit allen teilen. Jetzt freigeben?
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await approveCustomCollection(customCollection.id, "REJECTED");
                      showToast("Öffentliche Freigabe abgelehnt.", { type: "info" });
                    }}
                    className="min-h-[44px] sm:min-h-0 px-3 py-2 sm:py-1.5 rounded-xl bg-card hover:bg-rose-500/10 text-rose-700 dark:text-rose-300 text-xs font-bold border border-rose-500/35 flex items-center gap-1 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Ablehnen</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await approveCustomCollection(customCollection.id, "APPROVED");
                      showToast("Kollektion ist jetzt für alle freigegeben.", { type: "success" });
                    }}
                    className="min-h-[44px] sm:min-h-0 px-4 py-2 sm:py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <Check className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
                    <span>Freigeben</span>
                  </button>
                </div>
              </div>
            )}

          {/* Admin Promote-to-Official Bar */}
          {customCollection &&
            isAdmin &&
            customCollection.visibility === "PUBLIC" &&
            (() => {
              const officialCat = normalizeOfficialCategory(customCollection.officialCategory);
              return (
                <div className="mb-6 p-4 rounded-2xl bg-card border border-border flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2 text-xs sm:text-sm font-black text-foreground">
                      <Award className="w-4 h-4 text-primary-text shrink-0" aria-hidden="true" />
                      <span>
                        {officialCat
                          ? `Offizielle Kollektion (${OFFICIAL_CATEGORY_META[officialCat].longLabel})`
                          : "In Offizielle Listen aufnehmen"}
                      </span>
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      {officialCat
                        ? `@${customCollection.ownerName} kann diese Liste weiterhin bearbeiten.`
                        : `Beim Aufnehmen erhält @${customCollection.ownerName} eine E-Mail-Benachrichtigung und behält Bearbeitungsrechte.`}
                    </p>
                  </div>
                  <OfficialPromoteButtons
                    collectionId={customCollection.id}
                    currentCategory={officialCat}
                    promotingId={promotingId}
                    onPromote={handlePromote}
                    variant="detail"
                  />
                </div>
              );
            })()}

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <div className="max-w-3xl">
              <div className="flex flex-wrap items-center gap-2 mb-3">
                {customCollection ? (
                  <>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-primary-soft border border-primary/30 text-primary-text">
                      <span>{customCollection.emoji}</span>
                      <span>Kollektion von @{customCollection.ownerName}</span>
                    </span>

                    {customCollection.visibility === "PRIVATE" && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-muted border border-border text-muted-foreground">
                        <Lock className="w-3 h-3" aria-hidden="true" />
                        <span>Privat (Nur für dich)</span>
                      </span>
                    )}

                    {customCollection.visibility === "FRIENDS" && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-muted border border-border text-foreground">
                        <Users className="w-3 h-3 text-primary-text" aria-hidden="true" />
                        <span>
                          {customCollection.targetType === "CUSTOM" &&
                          customCollection.targetNames?.length
                            ? `Geteilt mit: ${customCollection.targetNames.join(", ")}`
                            : "Mit Freunden geteilt"}
                        </span>
                      </span>
                    )}

                    {customCollection.visibility === "PUBLIC" &&
                      (() => {
                        const officialCat = normalizeOfficialCategory(
                          customCollection.officialCategory
                        );
                        return (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-muted border border-border text-foreground">
                            {officialCat ? (
                              <>
                                <Award className="w-3 h-3 text-primary-text" aria-hidden="true" />
                                <span>{OFFICIAL_CATEGORY_META[officialCat].badgeLabel}</span>
                              </>
                            ) : customCollection.approvalStatus === "APPROVED" ? (
                              <>
                                <Globe className="w-3 h-3 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                                <span>Öffentlich (Freigegeben)</span>
                              </>
                            ) : (
                              <>
                                <Clock className="w-3 h-3 text-primary-text" aria-hidden="true" />
                                <span>Wartet auf Freigabe</span>
                              </>
                            )}
                          </span>
                        );
                      })()}
                  </>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-primary-soft border border-primary/30 text-primary-text">
                    <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      {activeCollection.category === "franchise"
                        ? "Universum / Filmreihe"
                        : "Regisseur-Sammlung"}
                    </span>
                  </span>
                )}
                <span className="text-xs text-muted-foreground" aria-hidden="true">·</span>
                <span className="text-xs font-bold text-foreground tabular-nums">{totalCount} Titel</span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-black text-foreground tracking-tight leading-tight">
                {customCollection ? `${customCollection.emoji} ` : ""}
                {activeCollection.name}
              </h1>
              {activeCollection.tagline && (
                <p className="mt-2 text-base text-primary-text font-medium italic">
                  &ldquo;{activeCollection.tagline}&rdquo;
                </p>
              )}
              <p className="mt-3 text-sm text-muted-foreground leading-relaxed max-w-2xl">
                {activeCollection.description}
              </p>

              {customCollection && (
                <div className="flex flex-wrap items-center gap-2.5 mt-5">
                  <button
                    type="button"
                    onClick={() => upvoteCustomCollection(customCollection.id)}
                    className={`min-h-[44px] sm:min-h-0 px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 border transition cursor-pointer tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                      hasUpvoted
                        ? "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/40"
                        : "bg-card hover:bg-muted text-foreground border-border"
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${hasUpvoted ? "fill-current" : ""}`} aria-hidden="true" />
                    <span>
                      {hasUpvoted ? "Gefällt dir" : "Kollektion liken"} ({customCollection.upvoterIds.length})
                    </span>
                  </button>

                  <a
                    href="#comments"
                    className="min-h-[44px] sm:min-h-0 px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 bg-card hover:bg-muted text-foreground border border-border transition tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <MessageSquare className="w-4 h-4 text-primary-text" aria-hidden="true" />
                    <span>Kommentare ({customCollection.comments.length})</span>
                  </a>
                </div>
              )}
            </div>

            {/* Clean Editorial Progress Card (no nested box-in-box, no glow) */}
            <div className="p-5 rounded-2xl bg-card border border-border shadow-xs w-full lg:w-96 lg:flex-shrink-0 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {isComplete ? (
                    <Trophy className="w-5 h-5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  ) : (
                    <TrendingUp className="w-5 h-5 text-primary-text" aria-hidden="true" />
                  )}
                  <h2 className="text-sm font-bold text-foreground">Dein Fortschritt</h2>
                </div>
                <span
                  className={`text-2xl font-black tabular-nums ${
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

              <div className="w-full h-2.5 bg-muted rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-700 ${
                    isComplete
                      ? "bg-emerald-600 dark:bg-emerald-500"
                      : percent > 0
                      ? "bg-primary"
                      : "bg-transparent"
                  }`}
                  style={{ width: `${percent}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-xs text-muted-foreground pt-1 font-medium tabular-nums">
                <span>
                  <strong className="text-foreground">{watchedCount}</strong> von {totalCount} gesehen
                </span>
                <span>
                  {isComplete ? (
                    <span className="text-emerald-700 dark:text-emerald-400 font-bold">
                      100% komplett
                    </span>
                  ) : (
                    <span>
                      Noch <strong className="text-foreground">{remainingCount}</strong> übrig
                    </span>
                  )}
                </span>
              </div>

              <p className="text-xs text-muted-foreground pt-2.5 border-t border-border leading-relaxed">
                {isComplete
                  ? "Du hast jeden einzelnen Titel dieser Kollektion gesehen."
                  : watchedCount > 0
                  ? `Dir fehlen noch ${remainingCount} Titel bis zur Komplettierung.`
                  : "Du hast noch keinen Titel dieser Kollektion als gesehen markiert."}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Filter and Sorting Toolbar (collapsible via MobileFilterBar on < md) */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6 sm:mt-8 space-y-5">
        <MobileFilterBar
          summary={filterSummaryParts.join(" · ")}
          activeCount={activeFilterCount}
          resultLabel={`${displayedMovies.length} Titel`}
          onReset={resetFilters}
        >
          <div className="space-y-3">
            {/* Row 1: Status Filter & Media Type & Sort */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-2.5 rounded-2xl bg-card border border-border">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <div className="flex items-center gap-1 overflow-x-auto scrollbar-none scroll-fade-x max-w-full">
                  <button
                    type="button"
                    onClick={() => setFilterMode("all")}
                    className={`min-h-[44px] sm:min-h-0 px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap flex-shrink-0 cursor-pointer tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                      filterMode === "all"
                        ? "bg-primary text-primary-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted"
                    }`}
                  >
                    Alle ({totalCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterMode("unwatched")}
                    className={`min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap flex-shrink-0 cursor-pointer tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                      filterMode === "unwatched"
                        ? "bg-primary text-primary-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted"
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Ungesehen ({remainingCount})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterMode("watched")}
                    className={`min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap flex-shrink-0 cursor-pointer tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                      filterMode === "watched"
                        ? "bg-emerald-600 text-white shadow-xs"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted"
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Gesehen ({watchedCount})</span>
                  </button>
                </div>

                {hasTvSeries && (
                  <div className="flex items-center gap-1 sm:pl-2 sm:border-l sm:border-border overflow-x-auto scrollbar-none scroll-fade-x max-w-full">
                    <button
                      type="button"
                      onClick={() => setMediaTypeFilter("ALL")}
                      className={`min-h-[44px] sm:min-h-0 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                        mediaTypeFilter === "ALL"
                          ? "bg-muted text-foreground border border-border-strong"
                          : "text-muted-foreground hover:text-foreground border border-transparent"
                      }`}
                    >
                      Alles
                    </button>
                    <button
                      type="button"
                      onClick={() => setMediaTypeFilter("movie")}
                      className={`min-h-[44px] sm:min-h-0 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1 cursor-pointer tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                        mediaTypeFilter === "movie"
                          ? "bg-primary-soft text-primary-text border border-primary/40"
                          : "text-muted-foreground hover:text-foreground border border-transparent"
                      }`}
                    >
                      <Film className="w-3 h-3" aria-hidden="true" />
                      <span>Filme ({movieCount})</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setMediaTypeFilter("tv")}
                      className={`min-h-[44px] sm:min-h-0 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1 cursor-pointer tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                        mediaTypeFilter === "tv"
                          ? "bg-primary-soft text-primary-text border border-primary/40"
                          : "text-muted-foreground hover:text-foreground border border-transparent"
                      }`}
                    >
                      <Tv className="w-3 h-3" aria-hidden="true" />
                      <span>Serien ({tvCount})</span>
                    </button>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 sm:pr-1">
                <label htmlFor="collection-sort" className="text-xs text-muted-foreground whitespace-nowrap">
                  Sortieren:
                </label>
                <select
                  id="collection-sort"
                  value={sortBy}
                  onChange={(e) =>
                    setSortBy(e.target.value as "custom_order" | "year_asc" | "rating_desc")
                  }
                  className="min-h-[44px] sm:min-h-0 flex-1 sm:flex-initial bg-input border border-border rounded-xl px-3 py-1.5 text-xs text-foreground cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:border-primary"
                >
                  <option value="custom_order">Reihenfolge der Kollektion</option>
                  <option value="year_asc">Chronologisch (Erscheinungsjahr)</option>
                  <option value="rating_desc">Höchstbewertet (TMDB / IMDb)</option>
                </select>
              </div>
            </div>

            {/* Row 2: SubGroup Pills */}
            {availableSubGroups.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none scroll-fade-x">
                <div className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground pr-2 flex-shrink-0">
                  <Filter className="w-3.5 h-3.5 text-primary-text" aria-hidden="true" />
                  <span>{activeCollection.subGroupLabel || "Filter"}:</span>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedSubGroup("ALL")}
                  className={`min-h-[44px] sm:min-h-0 px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    selectedSubGroup === "ALL"
                      ? "bg-primary-soft text-primary-text border border-primary/40"
                      : "bg-card border border-border text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Alle ({totalCount})
                </button>

                {availableSubGroups.map(({ name, count }) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => setSelectedSubGroup(name)}
                    className={`min-h-[44px] sm:min-h-0 flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition whitespace-nowrap cursor-pointer tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                      selectedSubGroup === name
                        ? "bg-primary-soft text-primary-text border border-primary/40 font-bold"
                        : "bg-card border border-border text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <span>{name}</span>
                    <span className="text-[10px] opacity-75">({count})</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </MobileFilterBar>

        {/* Movies Grid — Keyboard-accessible semantic <article> + primary <button> + sibling quick actions */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-5 pt-1">
          {displayedMovies.map((movie, idx) => {
            const watchedData = myWatchedMap.get(movie.id);
            const isWatched = myWatchedMap.has(movie.id);
            const isOnWatchlist = myWatchlistSet.has(movie.id);
            const isTv = movie.mediaType === "tv";

            return (
              <article
                key={`${movie.mediaType || "movie"}_${movie.id}`}
                className="group flex flex-col rounded-2xl overflow-hidden bg-card border border-border hover:border-primary/40 transition duration-200 shadow-xs hover:shadow-md"
              >
                <button
                  type="button"
                  onClick={() =>
                    openMediaModal({
                      id: movie.id,
                      mediaType: movie.mediaType || "movie",
                      title: movie.title,
                      posterPath: movie.posterPath,
                    })
                  }
                  className="flex-1 flex flex-col text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset"
                >
                  {/* Poster Container */}
                  <div className="relative aspect-[2/3] w-full bg-muted overflow-hidden">
                    {movie.posterPath ? (
                      <Image
                        src={`https://image.tmdb.org/t/p/w500${movie.posterPath}`}
                        alt={movie.title}
                        fill
                        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
                        className="object-cover group-hover:scale-105 transition duration-500 ease-out"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center text-muted-foreground">
                        {isTv ? (
                          <Tv className="w-8 h-8 mb-2" aria-hidden="true" />
                        ) : (
                          <Film className="w-8 h-8 mb-2" aria-hidden="true" />
                        )}
                        <span className="text-xs">{movie.title}</span>
                      </div>
                    )}

                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent opacity-60 group-hover:opacity-40 transition" />

                    <span className="absolute top-2 left-2 bg-black/75 backdrop-blur-md px-2 py-0.5 rounded-md border border-white/10 text-[10px] font-black text-amber-300 tabular-nums">
                      #{idx + 1}
                    </span>

                    <span className="absolute top-2 right-2 flex items-center gap-1 bg-black/75 backdrop-blur-md px-2 py-0.5 rounded-md border border-white/10 text-[10px] font-bold text-amber-300 tabular-nums">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" aria-hidden="true" />
                      <span>{movie.voteAverage}</span>
                    </span>

                    {isWatched && (
                      <span className="absolute bottom-2 left-2 right-2 bg-emerald-600/95 backdrop-blur-md text-white font-bold text-[11px] py-1 px-2 rounded-lg flex items-center justify-center gap-1 shadow tabular-nums">
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          Gesehen{watchedData?.rating ? ` (${watchedData.rating}/10)` : ""}
                        </span>
                      </span>
                    )}

                    {!isWatched && isOnWatchlist && (
                      <span className="absolute bottom-2 left-2 right-2 bg-primary/95 backdrop-blur-md text-primary-foreground font-bold text-[11px] py-1 px-2 rounded-lg flex items-center justify-center gap-1 shadow">
                        <Check className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
                        <span>Auf Merkliste</span>
                      </span>
                    )}
                  </div>

                  {/* Title & Meta */}
                  <div className="px-3 pt-3 pb-2 w-full">
                    <h3 className="text-xs sm:text-sm font-bold text-foreground group-hover:text-primary-text transition line-clamp-1 leading-snug">
                      {movie.title}
                    </h3>
                    <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground mt-0.5 tabular-nums">
                      {isTv ? (
                        <span className="text-[10px] uppercase font-bold text-primary-text">
                          Serie
                        </span>
                      ) : (
                        <span>{movie.releaseYear}</span>
                      )}
                      {movie.subGroup && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="truncate font-medium">{movie.subGroup}</span>
                        </>
                      )}
                    </div>
                  </div>
                </button>

                {/* Sibling Quick Action Buttons */}
                <div className="flex items-center gap-1.5 px-3 pb-3 pt-2 border-t border-border">
                  <button
                    type="button"
                    onClick={() => handleToggleWatched(movie)}
                    title={
                      isWatched
                        ? "Als ungesehen markieren"
                        : "Als gesehen markieren & bewerten"
                    }
                    className={`flex-1 min-h-[44px] sm:min-h-0 py-2 sm:py-1.5 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                      isWatched
                        ? "bg-emerald-600 text-white hover:bg-emerald-500"
                        : "bg-muted hover:bg-secondary text-foreground border border-border"
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{isWatched ? "Gesehen" : "Gesehen?"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleToggleWatchlist(movie)}
                    title={isOnWatchlist ? "Von Merkliste entfernen" : "Auf Merkliste setzen"}
                    aria-label={isOnWatchlist ? "Von Merkliste entfernen" : "Auf Merkliste setzen"}
                    className={`min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 py-2 sm:py-1.5 px-2.5 rounded-lg text-[11px] font-bold flex items-center justify-center transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                      isOnWatchlist
                        ? "bg-primary text-primary-foreground hover:bg-primary-hover"
                        : "bg-muted hover:bg-secondary text-foreground border border-border"
                    }`}
                  >
                    {isOnWatchlist ? (
                      <Check className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
                    ) : (
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        {/* Comments & Likes Section for Custom/Friend Collections */}
        {isCustom && customCollection && (
          <section
            id="comments"
            className="mt-10 p-5 sm:p-7 rounded-2xl bg-card border border-border space-y-5"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-4">
              <div>
                <h2 className="text-lg sm:text-xl font-black text-foreground flex items-center gap-2 tabular-nums">
                  <MessageSquare className="w-5 h-5 text-primary-text" aria-hidden="true" />
                  <span>Kommentare &amp; Diskussion ({customCollection.comments.length})</span>
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Tauscht euch über die Kollektion von @{customCollection.ownerName} aus oder gebt Tipps für weitere Titel.
                </p>
              </div>

              <button
                type="button"
                onClick={() => upvoteCustomCollection(customCollection.id)}
                className={`min-h-[44px] sm:min-h-0 px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 border transition self-start cursor-pointer tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  hasUpvoted
                    ? "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/40"
                    : "bg-muted hover:bg-secondary text-foreground border-border"
                }`}
              >
                <Heart className={`w-4 h-4 ${hasUpvoted ? "fill-current" : ""}`} aria-hidden="true" />
                <span>{customCollection.upvoterIds.length} Likes</span>
              </button>
            </div>

            {customCollection.comments.length === 0 ? (
              <div className="py-6 text-center text-xs text-muted-foreground">
                Noch keine Kommentare zu dieser Kollektion. Schreib als Erste(r), wie dir die Auswahl von @{customCollection.ownerName} gefällt.
              </div>
            ) : (
              <div className="divide-y divide-border">
                {customCollection.comments.map((c) => {
                  const isMyComment = isCurrentUserMatch(currentUser, {
                    userId: c.userId,
                    userName: c.userName,
                  });

                  return (
                    <div
                      key={c.id}
                      className="py-3.5 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-bold text-foreground">@{c.userName}</span>
                          {c.userId === customCollection.ownerId && (
                            <span className="px-1.5 py-0.5 rounded bg-primary-soft text-primary-text text-[10px] font-bold border border-primary/30">
                              Ersteller
                            </span>
                          )}
                          <span className="text-[11px] text-muted-foreground tabular-nums">
                            {new Date(c.createdAt).toLocaleDateString("de-DE", {
                              day: "2-digit",
                              month: "2-digit",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-foreground leading-relaxed whitespace-pre-wrap break-words">
                          {c.text}
                        </p>
                      </div>

                      {(isMyComment || isMine || isAdmin) && (
                        <button
                          type="button"
                          onClick={async () => {
                            const ok = await confirmDialog({
                              title: "Kommentar löschen?",
                              message: "Möchtest du diesen Kommentar wirklich löschen?",
                              confirmLabel: "Löschen",
                              dangerous: true,
                            });
                            if (ok) {
                              await deleteCustomCollectionComment(customCollection.id, c.id);
                            }
                          }}
                          className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 flex items-center justify-center p-2 sm:p-1.5 rounded-lg text-muted-foreground hover:text-rose-700 dark:hover:text-rose-300 hover:bg-rose-500/10 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                          title="Kommentar löschen"
                          aria-label="Kommentar löschen"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <form onSubmit={handleAddComment} className="flex flex-col sm:flex-row gap-2.5 pt-2 border-t border-border">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                aria-label="Kommentar zur Kollektion schreiben"
                placeholder={`Kommentar oder Filmvorschlag an @${customCollection.ownerName} schreiben...`}
                className="min-h-[44px] sm:min-h-0 flex-1 px-4 py-2.5 rounded-xl bg-input border border-border text-xs sm:text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:border-primary"
              />
              <button
                type="submit"
                disabled={!commentText.trim() || submittingComment}
                className="min-h-[44px] sm:min-h-0 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover disabled:opacity-40 text-primary-foreground font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <Send className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{submittingComment ? "Sende..." : "Kommentieren"}</span>
              </button>
            </form>
          </section>
        )}
      </div>

      {/* Edit Custom Collection Modal */}
      {customCollection && isEditModalOpen && (
        <CustomCollectionModal
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          editingCollection={customCollection}
        />
      )}

      {/* Admin Add Movie to Official Static Collection Modal */}
      {staticCollection && activeCollection && isAddOfficialMovieOpen && (
        <OfficialCollectionAddMovieModal
          isOpen={isAddOfficialMovieOpen}
          onClose={() => setIsAddOfficialMovieOpen(false)}
          collection={activeCollection}
          existingMovies={activeCollection.movies}
          adminAddedMovies={adminAddedMoviesForStatic}
        />
      )}
    </div>
  );
}
