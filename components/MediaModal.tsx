"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import { COLLECTIONS_DATA } from "@/lib/collections";
import {
  MediaDetails,
  CountryWatchData,
  GlobalProviderVpnMatch,
  WatchProviderItem,
  normalizeProviderKey,
  resolveItemGenres,
  getGenreMeta,
  formatGermanReleaseDate,
} from "@/lib/tmdb";
import { useMedia } from "./MediaContext";
import { formatWatchedSeasons, resolveSelectedSeasons } from "@/lib/seasons";
import { TvStatusToggle, TvSeasonSelector } from "./TvSeasonControls";
import { useSession } from "next-auth/react";
import Image from "next/image";
import {
  X,
  Star,
  Film,
  Tv,
  Award,
  Globe2,
  Clock,
  Play,
  Check,
  Plus,
  Share2,
  ThumbsUp,
  MessageSquare,
  MessageSquareQuote,
  ExternalLink,
  ChevronRight,
  Filter,
  Layers,
  Calendar,
  Users,
  User,
  Pencil,
  Trash2,
} from "lucide-react";
import { RecommendationThread } from "./RecommendationThread";
import { BottomSheetDialog } from "./BottomSheetDialog";
import { buildMediaShareUrl, shareOrCopy } from "@/lib/share";

interface MediaModalProps {
  media: {
    id: number;
    mediaType: "movie" | "tv";
    title?: string;
    posterPath?: string | null;
    genreIds?: number[];
  };
  onClose: () => void;
}

export function MediaModal({ media, onClose }: MediaModalProps) {
  const { data: session } = useSession();
  const {
    openMediaModal,
    closeMediaModal,
    communityData,
    friendGroups,
    updateMediaStatus,
    submitRecommendation,
    updateRecommendation,
    deleteRecommendation,
    upvoteRecommendation,
    userSubscriptions,
    openSubscriptions,
    onlyMySubs,
    setOnlyMySubs,
    toggleOnlyMySubs,
    showToast,
    confirmDialog,
  } = useMedia();

  const curatedCollection = useMemo(() => {
    return COLLECTIONS_DATA.find((col) => col.movies.some((m) => m.id === media.id));
  }, [media.id]);

  const [details, setDetails] = useState<MediaDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"de" | "vpn" | "friends">("de");
  const [showTrailer, setShowTrailer] = useState(false);
  const [showRentBuyManually, setShowRentBuyManually] = useState(false);

  const isTv = media.mediaType === "tv";
  const mediaNoun = isTv ? "die Serie" : "den Film";
  const mediaPronoun = isTv ? "sie" : "ihn";
  const mediaSubject = isTv ? "sie" : "er";
  const mediaDativ = isTv ? "dieser Serie" : "diesem Film";

  // Recommendation form state
  const [showRecForm, setShowRecForm] = useState(false);
  const [recRating, setRecRating] = useState(9);
  const [recComment, setRecComment] = useState("");
  const [recTags, setRecTags] = useState<string[]>(["🔥 Absolutes Muss"]);
  const [submittingRec, setSubmittingRec] = useState(false);

  // Recommendation audience state (all friends vs specific groups / friends)
  const [recAudience, setRecAudience] = useState<"ALL" | "TARGETED">("ALL");
  const [selectedTargetGroups, setSelectedTargetGroups] = useState<string[]>([]);
  const [selectedTargetFriends, setSelectedTargetFriends] = useState<{ id: string; name: string }[]>([]);
  const [customTargetInput, setCustomTargetInput] = useState("");

  const toggleTargetGroup = (grp: { id: string; name: string }) => {
    setSelectedTargetGroups((prev) =>
      prev.includes(grp.id) ? prev.filter((id) => id !== grp.id) : [...prev, grp.id]
    );
  };

  const toggleTargetFriend = (friend: { id: string; name: string }) => {
    setSelectedTargetFriends((prev) =>
      prev.some((f) => f.id === friend.id || f.name.toLowerCase() === friend.name.toLowerCase())
        ? prev.filter((f) => f.id !== friend.id && f.name.toLowerCase() !== friend.name.toLowerCase())
        : [...prev, friend]
    );
  };

  const addCustomTarget = () => {
    const trimmed = customTargetInput.trim().replace(/^@/, "");
    if (!trimmed) return;
    if (!selectedTargetFriends.some((f) => f.name.toLowerCase() === trimmed.toLowerCase())) {
      setSelectedTargetFriends((prev) => [...prev, { id: `custom_${Date.now()}`, name: trimmed }]);
    }
    setCustomTargetInput("");
  };

  // Status rating dialog
  const [userRatingInput, setUserRatingInput] = useState<number>(8);
  const [showRatingSelector, setShowRatingSelector] = useState(false);
  const [ratingDrawerMode, setRatingDrawerMode] = useState<"WATCHED" | "WATCHING">("WATCHED");

  // Thread dialogs in Modal
  const [openModalThreadIds, setOpenModalThreadIds] = useState<Set<string>>(new Set());
  const toggleModalThread = (recId: string) => {
    setOpenModalThreadIds((prev) => {
      const next = new Set(prev);
      if (next.has(recId)) next.delete(recId);
      else next.add(recId);
      return next;
    });
  };

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    fetch(`/api/tmdb/details?id=${media.id}&type=${media.mediaType}`)
      .then((res) => res.json())
      .then((data) => {
        if (isMounted) {
          setDetails(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        console.error("Failed to load details:", err);
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [media.id, media.mediaType]);

  const handleShareMedia = async () => {
    const title = details?.title || media.title || "CineCircle Empfehlung";
    const url = buildMediaShareUrl(media.mediaType, media.id);
    const outcome = await shareOrCopy({
      title,
      text: `Schau dir „${title}“ auf CineCircle an (inkl. Streaming- & VPN-Finder):`,
      url,
    });
    if (outcome === "copied") {
      showToast("Link zum Teilen in die Zwischenablage kopiert!", { type: "success" });
    } else if (outcome === "error") {
      showToast("Teilen wird auf diesem Gerät nicht unterstützt.", { type: "error" });
    }
  };

  // Current user identification
  const myUserId = (session?.user as any)?.id;
  const myName = session?.user?.name;
  const myEmail = session?.user?.email?.toLowerCase();

  const isMe = (userId?: string | null, userName?: string | null, userEmail?: string | null) => {
    if (myUserId && userId && userId === myUserId) return true;
    if (myName && userName && userName.toLowerCase() === myName.toLowerCase()) return true;
    if (myEmail && userEmail && userEmail.toLowerCase() === myEmail) return true;
    return false;
  };

  // Watched: Me vs Friends
  const allWatched = communityData.mediaStatuses.filter(
    (m) => m.tmdbId === media.id && m.mediaType === media.mediaType && m.status === "WATCHED"
  );
  const myWatched = allWatched.find((m) => isMe(m.userId, m.userName, (m as any).userEmail));
  const otherFriendsWatched = allWatched.filter(
    (m) => !isMe(m.userId, m.userName, (m as any).userEmail)
  );

  // Currently Watching (TV Series only)
  const allWatching = isTv
    ? communityData.mediaStatuses.filter(
        (m) => m.tmdbId === media.id && m.mediaType === "tv" && m.status === "WATCHING"
      )
    : [];
  const myWatching = allWatching.find((m) => isMe(m.userId, m.userName, (m as any).userEmail));
  const otherFriendsWatching = allWatching.filter(
    (m) => !isMe(m.userId, m.userName, (m as any).userEmail)
  );

  // Watchlist: Other Friends
  const otherFriendsWatchlist = communityData.mediaStatuses.filter(
    (m) =>
      m.tmdbId === media.id &&
      m.mediaType === media.mediaType &&
      m.status === "WATCHLIST" &&
      !isMe(m.userId, m.userName, (m as any).userEmail)
  );

  // Recommendations: Me vs Friends
  const allRecs = communityData.recommendations.filter(
    (r) => r.tmdbId === media.id && r.mediaType === media.mediaType
  );
  const myRec = allRecs.find((r) => isMe(r.userId, r.userName, (r as any).userEmail));
  const otherFriendsRecs = allRecs.filter(
    (r) => !isMe(r.userId, r.userName, (r as any).userEmail)
  );

  const targetedRecForMe = useMemo(() => {
    return otherFriendsRecs.find((r) => {
      if (r.targetType === "ALL" && (!r.targetNames || r.targetNames.length === 0)) {
        return false;
      }
      return true;
    });
  }, [otherFriendsRecs]);

  const itemGenres = resolveItemGenres(media.mediaType, media.genreIds, details?.genres);

  const myStatusObj = communityData.mediaStatuses.find(
    (m) =>
      m.tmdbId === media.id &&
      m.mediaType === media.mediaType &&
      isMe(m.userId, m.userName, (m as any).userEmail)
  );

  const [selectedTvSeasons, setSelectedTvSeasons] = useState<number[]>([]);
  const [showTvSeasonEditor, setShowTvSeasonEditor] = useState<boolean>(false);
  const [isSavingStatus, setIsSavingStatus] = useState<boolean>(false);
  const hasUserEditedSeasonsRef = useRef<boolean>(false);
  const currentMediaIdRef = useRef<number | null>(null);

  const totalTvSeasons = useMemo(() => {
    return (
      details?.numberOfSeasons ||
      (details?.seasons ? details.seasons.length : myStatusObj?.totalSeasons || 1)
    );
  }, [details, myStatusObj]);

  useEffect(() => {
    if (media.id !== currentMediaIdRef.current) {
      currentMediaIdRef.current = media.id;
      hasUserEditedSeasonsRef.current = false;
    }
  }, [media.id]);

  useEffect(() => {
    if (isTv) {
      if (hasUserEditedSeasonsRef.current) return;
      setSelectedTvSeasons(
        resolveSelectedSeasons(myStatusObj?.watchedSeasons, totalTvSeasons, "WATCHED")
      );
    }
  }, [isTv, myStatusObj?.watchedSeasons, totalTvSeasons]);

  const handleSeasonEditorChange = (updater: number[] | ((prev: number[]) => number[])) => {
    hasUserEditedSeasonsRef.current = true;
    setSelectedTvSeasons(updater);
  };

  const handleStatusChange = async (
    status: "WATCHED" | "WATCHLIST" | "WATCHING" | "NONE",
    rating?: number
  ) => {
    if (!session) {
      showToast("Bitte logge dich ein, um Filme auf deiner Liste zu speichern!", {
        type: "info",
        actionLabel: "Einloggen",
        actionHref: "/login",
      });
      return;
    }
    const safeStatus = status === "WATCHING" && !isTv ? "WATCHED" : status;
    const isSeasonStatus = safeStatus === "WATCHED" || safeStatus === "WATCHING";
    const finalSeasons =
      isTv && isSeasonStatus
        ? resolveSelectedSeasons(selectedTvSeasons, totalTvSeasons, safeStatus)
        : undefined;

    setIsSavingStatus(true);
    try {
      await updateMediaStatus({
        tmdbId: media.id,
        mediaType: media.mediaType,
        title: details?.title || media.title || "Titel",
        posterPath: details?.posterPath || media.posterPath || null,
        releaseYear: details?.releaseYear || null,
        status: safeStatus,
        rating: rating ?? (isSeasonStatus ? userRatingInput : undefined),
        watchedSeasons: finalSeasons,
        totalSeasons: isTv && isSeasonStatus ? totalTvSeasons : undefined,
      });
      hasUserEditedSeasonsRef.current = false;
      setShowRatingSelector(false);
      showToast(
        safeStatus === "NONE"
          ? "Von deiner Liste entfernt"
          : isTv && finalSeasons
          ? safeStatus === "WATCHING"
            ? `Aktuell am Schauen gespeichert (${formatWatchedSeasons(finalSeasons, totalTvSeasons)})`
            : `Gespeichert (${formatWatchedSeasons(finalSeasons, totalTvSeasons)})`
          : "Status erfolgreich gespeichert!",
        { type: "success" }
      );
    } catch (err) {
      console.error("Error saving status:", err);
      showToast("Fehler beim Speichern. Bitte erneut versuchen.", { type: "error" });
    } finally {
      setIsSavingStatus(false);
    }
  };

  const handleRecSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) {
      showToast("Bitte logge dich ein, um eine Empfehlung abzugeben!", {
        type: "info",
        actionLabel: "Einloggen",
        actionHref: "/login",
      });
      return;
    }

    const isTargeted =
      recAudience === "TARGETED" &&
      (selectedTargetGroups.length > 0 || selectedTargetFriends.length > 0);

    let targetType: "ALL" | "GROUPS" | "FRIENDS" | "CUSTOM" = "ALL";
    const targetNames: string[] = [];
    const targetGroupIds: string[] = [];
    const targetUserIds: string[] = [];

    if (isTargeted) {
      if (selectedTargetGroups.length > 0 && selectedTargetFriends.length === 0) {
        targetType = "GROUPS";
      } else if (selectedTargetFriends.length > 0 && selectedTargetGroups.length === 0) {
        targetType = "FRIENDS";
      } else {
        targetType = "CUSTOM";
      }

      for (const gId of selectedTargetGroups) {
        const grp = friendGroups.find((g) => g.id === gId);
        if (grp) {
          targetGroupIds.push(grp.id);
          targetNames.push(`@${grp.name}`);
        }
      }

      for (const f of selectedTargetFriends) {
        if (!f.id.startsWith("custom_")) {
          targetUserIds.push(f.id);
        }
        targetNames.push(f.name);
      }
    }

    setSubmittingRec(true);
    if (myRec) {
      await updateRecommendation({
        recommendationId: myRec.id,
        rating: recRating,
        comment: recComment.trim(),
        tags: recTags,
        targetType,
        targetNames,
        targetGroupIds,
        targetUserIds,
      });
    } else {
      await submitRecommendation({
        tmdbId: media.id,
        mediaType: media.mediaType,
        title: details?.title || media.title || "Titel",
        posterPath: details?.posterPath || media.posterPath || null,
        backdropPath: details?.backdropPath || null,
        releaseYear: details?.releaseYear || null,
        rating: recRating,
        comment: recComment.trim(),
        tags: recTags,
        targetType,
        targetNames,
        targetGroupIds,
        targetUserIds,
      });
    }
    setSubmittingRec(false);
    setShowRecForm(false);
    setActiveTab("friends");
  };

  const handleOpenRecForm = () => {
    if (myRec) {
      setRecRating(myRec.rating || 9);
      setRecComment(myRec.comment || "");
      setRecTags(myRec.tags && myRec.tags.length > 0 ? myRec.tags : ["🔥 Absolutes Muss"]);
      if (
        myRec.targetType &&
        myRec.targetType !== "ALL" &&
        ((myRec.targetNames && myRec.targetNames.length > 0) ||
          (myRec.targetGroupIds && myRec.targetGroupIds.length > 0))
      ) {
        setRecAudience("TARGETED");
        setSelectedTargetGroups(myRec.targetGroupIds || []);
        const friendsFromRec = (myRec.targetNames || [])
          .filter((t) => !t.startsWith("@"))
          .map((name, idx) => ({ id: myRec.targetUserIds?.[idx] || `custom_${idx}`, name }));
        setSelectedTargetFriends(friendsFromRec);
      } else {
        setRecAudience("ALL");
        setSelectedTargetGroups([]);
        setSelectedTargetFriends([]);
      }
    } else {
      setRecRating(9);
      setRecComment("");
      setRecTags(["🔥 Absolutes Muss"]);
      setRecAudience("ALL");
      setSelectedTargetGroups([]);
      setSelectedTargetFriends([]);
    }
    setShowRecForm(true);
  };

  const handleDeleteMyRec = async () => {
    if (!myRec) return;
    const confirmed = await confirmDialog({
      title: "Empfehlung entfernen?",
      message: "Möchtest du deine Empfehlung wirklich entfernen?",
      confirmLabel: "Entfernen",
      dangerous: true,
    });
    if (confirmed) {
      setSubmittingRec(true);
      await deleteRecommendation(myRec.id);
      setSubmittingRec(false);
      setShowRecForm(false);
    }
  };

  const toggleTag = (tag: string) => {
    if (recTags.includes(tag)) {
      setRecTags(recTags.filter((t) => t !== tag));
    } else {
      setRecTags([...recTags, tag]);
    }
  };

  // Helper to check if a provider matches user's active subscriptions
  const isProviderInSubs = (providerName: string) => {
    const { key } = normalizeProviderKey(providerName);
    return userSubscriptions.includes(key);
  };

  // German Watch Providers
  const rawFlatrateDE = details?.watchProvidersDE?.flatrate || [];
  const rawFreeDE = details?.watchProvidersDE?.free || [];
  const rawRentDE = details?.watchProvidersDE?.rent || [];
  const rawBuyDE = details?.watchProvidersDE?.buy || [];

  const displayedFlatrateDE = rawFlatrateDE.filter((p) => {
    if (!onlyMySubs) return true;
    return isProviderInSubs(p.provider_name);
  });

  const displayedFreeDE = rawFreeDE.filter((p) => {
    if (!onlyMySubs) return true;
    return isProviderInSubs(p.provider_name);
  });

  const displayedRentDE = onlyMySubs && !showRentBuyManually ? [] : rawRentDE;
  const displayedBuyDE = onlyMySubs && !showRentBuyManually ? [] : rawBuyDE;

  const hiddenDECount =
    rawFlatrateDE.length -
    displayedFlatrateDE.length +
    (rawFreeDE.length - displayedFreeDE.length) +
    (onlyMySubs && !showRentBuyManually ? rawRentDE.length + rawBuyDE.length : 0);

  // Global VPN Providers
  const rawVpnProviders = details?.vpnProviders || [];
  const displayedVpnProviders = rawVpnProviders.filter((prov) => {
    if (!onlyMySubs) return true;
    return userSubscriptions.includes(prov.normalizedKey);
  });

  const myVpnMatches = rawVpnProviders.filter((prov) =>
    userSubscriptions.includes(prov.normalizedKey)
  );

  const formatShortDeDate = (dateInput: number | string) => {
    const d = typeof dateInput === "number" ? new Date(dateInput * 1000) : new Date(dateInput);
    if (isNaN(d.getTime())) return null;
    return d.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" });
  };

  const renderDeProviderChip = (p: WatchProviderItem, highlightSub: boolean) => {
    const inMySubs = highlightSub && isProviderInSubs(p.provider_name);
    const expiryLabel =
      typeof p.expiresOn === "number" && p.expiresOn * 1000 > Date.now() && p.expiresOn * 1000 - Date.now() <= 30 * 24 * 60 * 60 * 1000
        ? `Bis ${formatShortDeDate(p.expiresOn)}`
        : p.expiresSoon
        ? "Läuft bald aus"
        : null;
    const safeDeepLink = p.deepLink && p.deepLink.startsWith("https://") ? p.deepLink : undefined;
    const chipClass = `flex items-center gap-2.5 p-2 pr-3.5 rounded-xl border transition ${
      inMySubs
        ? "bg-primary-soft/50 border-primary/45 text-foreground"
        : "bg-muted/50 border-border text-foreground"
    } ${safeDeepLink ? "hover:border-primary/70 hover:bg-primary-soft/70 cursor-pointer" : ""}`;

    const content = (
      <>
        {p.logo_path ? (
          <Image
            src={`https://image.tmdb.org/t/p/w92${p.logo_path}`}
            alt={p.provider_name}
            width={32}
            height={32}
            className="rounded-lg shadow-xs flex-shrink-0"
          />
        ) : (
          <div className="w-8 h-8 rounded-lg bg-card border border-border flex items-center justify-center text-xs font-bold text-foreground flex-shrink-0">
            {p.provider_name.slice(0, 2).toUpperCase()}
          </div>
        )}
        <div className="flex flex-col">
          <span className="text-sm font-bold leading-tight text-foreground flex items-center gap-1">
            <span>{p.provider_name}</span>
            {safeDeepLink && <ExternalLink className="w-3 h-3 text-muted-foreground" />}
          </span>
          <div className="flex items-center gap-2">
            {inMySubs && (
              <span className="text-[10px] text-primary-text font-semibold">Dein Abo ✓</span>
            )}
            {expiryLabel && (
              <span className="text-[10px] text-amber-700 dark:text-amber-300 font-semibold tabular-nums">
                {expiryLabel}
              </span>
            )}
          </div>
        </div>
      </>
    );

    if (safeDeepLink) {
      return (
        <a
          key={p.provider_id}
          href={safeDeepLink}
          target="_blank"
          rel="noopener noreferrer"
          title={`Direkt bei ${p.provider_name} öffnen`}
          className={chipClass}
        >
          {content}
        </a>
      );
    }
    return (
      <div key={p.provider_id} className={chipClass}>
        {content}
      </div>
    );
  };

  const renderStatusUserList = ({
    myItem,
    otherItems,
    myLabel,
    myRowClass,
    myBadgeClass,
    otherLinkHoverClass,
    otherBadgeClass,
  }: {
    myItem: typeof myWatched;
    otherItems: typeof otherFriendsWatched;
    myLabel: string;
    myRowClass: string;
    myBadgeClass: string;
    otherLinkHoverClass: string;
    otherBadgeClass: string;
  }) => (
    <div className="space-y-2">
      {[
        ...(myItem ? [{ entry: myItem, isSelf: true }] : []),
        ...otherItems.map((entry) => ({ entry, isSelf: false })),
      ].map(({ entry, isSelf }) => (
        <div
          key={isSelf ? `self-${entry.id}` : entry.id}
          className={`flex items-center justify-between text-sm py-1.5 border-b gap-2 ${
            isSelf ? `${myRowClass} font-semibold` : "border-border/60 last:border-0"
          }`}
        >
          <div className="flex items-center gap-2 flex-wrap min-w-0">
            {isSelf ? (
              <span className="truncate">{myLabel}</span>
            ) : (
              <Link
                href={`/friends/${encodeURIComponent(entry.userId || entry.userName)}`}
                onClick={onClose}
                className={`text-foreground ${otherLinkHoverClass} font-medium transition-colors truncate`}
                title={`Profil von ${entry.userName} aufrufen`}
              >
                {entry.userName}
              </Link>
            )}
            {isTv && (
              <span
                className={`px-1.5 py-0.5 rounded text-[10px] font-bold border shrink-0 ${
                  isSelf ? myBadgeClass : otherBadgeClass
                }`}
              >
                {formatWatchedSeasons(entry.watchedSeasons, entry.totalSeasons || totalTvSeasons)}
              </span>
            )}
          </div>
          {entry.rating && (
            <span className="text-primary-text font-bold text-xs bg-primary-soft px-2 py-0.5 rounded border border-primary/25 shrink-0 tabular-nums">
              {entry.rating}/10 ★
            </span>
          )}
        </div>
      ))}
    </div>
  );

  return (
    <BottomSheetDialog
      isOpen={true}
      onClose={onClose}
      ariaLabel={details?.title || media.title || "Filmdetails"}
      maxWidthClass="max-w-4xl"
      panelClassName="bg-card text-foreground border-0 sm:border sm:border-border max-h-[95dvh] sm:max-h-[92dvh] h-[95dvh] sm:h-auto"
    >
      {/* Share & Close buttons */}
      <div className="absolute top-2.5 sm:top-4 right-2.5 sm:right-4 z-30 flex items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={handleShareMedia}
          className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 flex items-center justify-center p-2.5 rounded-full bg-black/60 hover:bg-black/80 text-white backdrop-blur-md border border-white/10 transition shadow-lg cursor-pointer"
          aria-label="Titel teilen"
          title="Titel teilen"
        >
          <Share2 className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>
        <button
          type="button"
          onClick={onClose}
          className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 flex items-center justify-center p-2.5 rounded-full bg-black/60 hover:bg-black/80 text-white backdrop-blur-md border border-white/10 transition shadow-lg cursor-pointer"
          aria-label="Schließen"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Scrollable Container */}
      <div className="overflow-y-auto flex-1 overscroll-contain pb-[calc(2rem+env(safe-area-inset-bottom))]">
          {/* Hero Backdrop Banner */}
          <div className={`relative w-full bg-muted ${showTrailer ? "aspect-video sm:aspect-auto sm:h-80" : "h-52 sm:h-80"}`}>
            {details?.backdropPath ? (
              <Image
                src={`https://image.tmdb.org/t/p/w1280${details.backdropPath}`}
                alt={details?.title || "Backdrop"}
                fill
                priority
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 896px"
              />
            ) : media.posterPath ? (
              <Image
                src={`https://image.tmdb.org/t/p/w780${media.posterPath}`}
                alt="Poster"
                fill
                className="object-cover blur-sm opacity-60"
                sizes="(max-width: 1024px) 100vw, 896px"
              />
            ) : null}

            <div className="absolute inset-0 bg-gradient-to-t from-card via-card/60 to-transparent" />

            {/* Trailer Play Button */}
            {details?.trailerKey && !showTrailer && (
              <div className="absolute inset-0 flex items-center justify-center">
                <button
                  type="button"
                  onClick={() => setShowTrailer(true)}
                  className="min-h-[44px] flex items-center gap-2 px-5 py-3 rounded-full bg-primary/95 hover:bg-primary-hover text-primary-foreground font-bold backdrop-blur-md shadow-xl transition hover:scale-105 cursor-pointer"
                >
                  <Play className="w-5 h-5 fill-current" />
                  Trailer abspielen
                </button>
              </div>
            )}

            {/* Embedded Trailer Overlay */}
            {showTrailer && details?.trailerKey && (
              <div className="absolute inset-0 z-20 bg-black">
                <iframe
                  src={`https://www.youtube.com/embed/${details.trailerKey}?autoplay=1&playsinline=1`}
                  title="Trailer"
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
                <button
                  type="button"
                  onClick={() => setShowTrailer(false)}
                  className="min-h-[44px] sm:min-h-0 absolute top-4 left-4 px-3 py-2 bg-black/70 text-white rounded-lg hover:bg-black cursor-pointer"
                >
                  Trailer schließen
                </button>
              </div>
            )}

            {/* Oscar Banner if applicable */}
            {details?.oscarInfo && (
              <div className="absolute top-4 left-4 z-10 flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-black/70 backdrop-blur-md border border-amber-400/40 text-amber-300 text-xs font-semibold shadow-lg">
                <Award className="w-4 h-4 text-amber-400 fill-amber-400" />
                <span className="tabular-nums">
                  {details.oscarInfo.oscarsWon}x Oscar-Gewinner ({details.oscarInfo.ceremonyYear})
                </span>
              </div>
            )}
          </div>

          {/* Header Info & Actions */}
          <div className="px-4 sm:px-6 -mt-12 sm:-mt-16 relative z-10">
            <div className="flex flex-col sm:flex-row gap-4 sm:gap-6 items-start">
              {/* Poster thumbnail */}
              <div className="w-28 sm:w-36 aspect-[2/3] rounded-2xl overflow-hidden shadow-xl border-2 border-border bg-muted flex-shrink-0 relative hidden sm:block">
                {details?.posterPath || media.posterPath ? (
                  <Image
                    src={`https://image.tmdb.org/t/p/w342${details?.posterPath || media.posterPath}`}
                    alt="Poster"
                    fill
                    className="object-cover"
                    sizes="144px"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                    <Film className="w-8 h-8" />
                  </div>
                )}
              </div>

              {/* Title & Metadata */}
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider bg-muted text-foreground border border-border">
                    {media.mediaType === "tv" ? "Serie" : "Film"}
                  </span>
                  {details?.isUpcoming ? (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-black bg-primary text-primary-foreground">
                      <Calendar className="w-3 h-3" aria-hidden="true" />
                      <span>{details.releaseDate ? "NOCH NICHT ERSCHIENEN" : "UPCOMING"}</span>
                    </span>
                  ) : details?.releaseYear ? (
                    <span className="text-sm text-muted-foreground font-medium tabular-nums">{details.releaseYear}</span>
                  ) : null}
                  {details?.runtime && (
                    <span className="flex items-center gap-1 text-sm text-muted-foreground tabular-nums">
                      <Clock className="w-3.5 h-3.5 text-muted-foreground" />
                      {Math.floor(details.runtime / 60)}h {details.runtime % 60}m
                    </span>
                  )}
                  {details?.numberOfSeasons && (
                    <span className="text-sm text-muted-foreground tabular-nums">
                      {details.numberOfSeasons} {details.numberOfSeasons === 1 ? "Staffel" : "Staffeln"}
                    </span>
                  )}
                </div>

                <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
                  {details?.title || media.title}
                </h2>
                {details?.tagline && (
                  <p className="text-sm italic text-muted-foreground mt-1">&quot;{details.tagline}&quot;</p>
                )}

                {/* Upcoming Release Date Banner */}
                {details?.isUpcoming && (
                  <div className="mt-2.5 inline-flex flex-wrap items-center gap-2 px-3 py-1.5 rounded-xl bg-primary-soft border border-primary/35 text-xs">
                    <Calendar className="w-4 h-4 text-primary-text flex-shrink-0" />
                    <span className="text-muted-foreground">
                      {details.releaseDate ? (
                        <>
                          <strong className="text-primary-text font-bold">Kinostart / Release:</strong>{" "}
                          <span className="text-foreground font-semibold tabular-nums">
                            {formatGermanReleaseDate(details.releaseDate)}
                          </span>
                        </>
                      ) : (
                        <>
                          <strong className="text-primary-text font-bold">Status:</strong>{" "}
                          <span className="text-foreground font-semibold">
                            Upcoming · Startdatum noch offen (In Produktion)
                          </span>
                        </>
                      )}
                    </span>
                  </div>
                )}

                {/* Prominent Genre Badges */}
                {itemGenres.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
                    {itemGenres.map((g) => (
                      <span
                        key={g.id || g.name}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-muted text-foreground border border-border"
                      >
                        <span>{g.emoji}</span>
                        <span>{g.name}</span>
                      </span>
                    ))}
                  </div>
                )}

                {/* Ratings & Quick Badges */}
                <div className="flex flex-wrap items-center gap-3 mt-3">
                  {details?.isUpcoming ? (
                    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-muted border border-border text-primary-text font-semibold text-xs">
                      <Calendar className="w-3.5 h-3.5 text-primary-text" aria-hidden="true" />
                      <span className="tabular-nums">
                        {details.releaseDate
                          ? `Start: ${formatGermanReleaseDate(details.releaseDate)}`
                          : "Upcoming · Unbewertet"}
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary-soft border border-primary/30 text-primary-text font-bold text-sm tabular-nums">
                      <Star className="w-4 h-4 fill-current" />
                      <span>{details?.voteAverage || "–"}/10</span>
                      <span className="text-xs text-muted-foreground font-normal">TMDB / IMDb</span>
                    </div>
                  )}

                  {/* Watched Badge */}
                  {(myWatched || otherFriendsWatched.length > 0) && (
                    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-semibold tabular-nums">
                      <Check className="w-3.5 h-3.5" />
                      <span>
                        {myWatched && otherFriendsWatched.length === 0
                          ? "Von dir gesehen"
                          : myWatched && otherFriendsWatched.length > 0
                          ? `Von dir & ${otherFriendsWatched.length} ${
                              otherFriendsWatched.length === 1 ? "Freund" : "Freunden"
                            } gesehen`
                          : otherFriendsWatched.length === 1
                          ? `${otherFriendsWatched[0].userName} hat ihn gesehen`
                          : `${otherFriendsWatched.length} Freunde gesehen`}
                      </span>
                    </div>
                  )}

                  {/* Targeted Recommendation Badge */}
                  {targetedRecForMe && (
                    <div className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-primary-soft border border-primary/35 text-primary-text text-xs font-bold">
                      <MessageSquareQuote className="w-3.5 h-3.5 text-primary-text" aria-hidden="true" />
                      <span>
                        {targetedRecForMe.targetNames?.some((t) => t.startsWith("@"))
                          ? `Für ${targetedRecForMe.targetNames.find((t) => t.startsWith("@"))} empfohlen`
                          : `Tipp speziell für dich von ${targetedRecForMe.userName}`}
                      </span>
                    </div>
                  )}

                  {/* Recommendation Badge */}
                  {(myRec || otherFriendsRecs.length > 0) && (
                    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-semibold tabular-nums">
                      <MessageSquareQuote className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {myRec && otherFriendsRecs.length === 0
                          ? "Von dir empfohlen"
                          : myRec && otherFriendsRecs.length > 0
                          ? `Von dir & ${otherFriendsRecs[0].userName} empfohlen`
                          : otherFriendsRecs.length === 1
                          ? `Tipp von ${otherFriendsRecs[0].userName}`
                          : `${allRecs.length}x empfohlen`}
                      </span>
                    </div>
                  )}

                  {/* Franchise / Filmreihe Quick Jump Badge */}
                  {details?.collection && details.collection.parts.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        const el = document.getElementById("franchise-collection");
                        if (el) el.scrollIntoView({ behavior: "smooth" });
                      }}
                      className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-muted hover:bg-secondary border border-border hover:border-primary/40 text-foreground text-xs font-bold transition cursor-pointer group/hint tabular-nums"
                    >
                      <Layers className="w-3.5 h-3.5 text-primary-text group-hover/hint:rotate-12 transition-transform" />
                      <span>Filmreihe: {details.collection.name} ({details.collection.parts.length} Teile) ↓</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Quick Action Bar (Watched, Watching [TV only], Watchlist, Recommend) */}
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 sm:gap-3 my-5 p-3 rounded-2xl bg-muted/50 border border-border">
              <button
                type="button"
                onClick={() => {
                  if (showRatingSelector && ratingDrawerMode === "WATCHED") {
                    setShowRatingSelector(false);
                  } else {
                    setRatingDrawerMode("WATCHED");
                    if (myStatusObj?.rating) setUserRatingInput(myStatusObj.rating);
                    setShowRatingSelector(true);
                  }
                }}
                className={`min-h-[44px] sm:min-h-0 flex items-center justify-center gap-2 px-3 sm:px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer tabular-nums ${
                  myStatusObj?.status === "WATCHED"
                    ? "bg-emerald-500 text-black"
                    : "bg-card hover:bg-secondary text-foreground border border-border"
                }`}
              >
                <Check className="w-4 h-4 stroke-[2.5] flex-shrink-0" />
                <span className="truncate">
                  {myStatusObj?.status === "WATCHED" || (showRatingSelector && ratingDrawerMode === "WATCHED" && isTv)
                    ? isTv
                      ? `Gesehen (${formatWatchedSeasons(
                          showRatingSelector ? selectedTvSeasons : myStatusObj?.watchedSeasons,
                          totalTvSeasons
                        )}${(showRatingSelector ? userRatingInput : myStatusObj?.rating) ? ` • ${showRatingSelector ? userRatingInput : myStatusObj?.rating}★` : ""})`
                      : `Gesehen (${(showRatingSelector ? userRatingInput : myStatusObj?.rating) ? `${showRatingSelector ? userRatingInput : myStatusObj?.rating}/10 ★` : "✓"})`
                    : "Als gesehen markieren"}
                </span>
              </button>

              {isTv && (
                <button
                  type="button"
                  onClick={() => {
                    if (showRatingSelector && ratingDrawerMode === "WATCHING") {
                      setShowRatingSelector(false);
                    } else {
                      setRatingDrawerMode("WATCHING");
                      setShowTvSeasonEditor(true);
                      if (myStatusObj?.rating) setUserRatingInput(myStatusObj.rating);
                      if (!myStatusObj?.watchedSeasons && !hasUserEditedSeasonsRef.current && totalTvSeasons > 1) {
                        setSelectedTvSeasons([1]);
                      }
                      setShowRatingSelector(true);
                    }
                  }}
                  className={`min-h-[44px] sm:min-h-0 flex items-center justify-center gap-2 px-3 sm:px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer tabular-nums ${
                    myStatusObj?.status === "WATCHING"
                      ? "bg-cyan-400 text-black ring-2 ring-cyan-500/40"
                      : "bg-card hover:bg-secondary text-cyan-700 dark:text-cyan-300 border border-cyan-500/30"
                  }`}
                >
                  <Tv className="w-4 h-4 flex-shrink-0" />
                  <span className="truncate">
                    {myStatusObj?.status === "WATCHING"
                      ? `Schaue ich (${formatWatchedSeasons(
                          myStatusObj.watchedSeasons,
                          totalTvSeasons
                        )}${myStatusObj.rating ? ` • ${myStatusObj.rating}★` : ""})`
                      : "Schaue ich"}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() =>
                  handleStatusChange(myStatusObj?.status === "WATCHLIST" ? "NONE" : "WATCHLIST")
                }
                className={`min-h-[44px] sm:min-h-0 flex items-center justify-center gap-2 px-3 sm:px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer ${
                  myStatusObj?.status === "WATCHLIST"
                    ? "bg-emerald-500 text-black ring-2 ring-emerald-500/40"
                    : "bg-card hover:bg-secondary text-foreground border border-border"
                }`}
              >
                {myStatusObj?.status === "WATCHLIST" ? (
                  <Check className="w-4 h-4 stroke-[2.5] flex-shrink-0" />
                ) : (
                  <Plus className="w-4 h-4 flex-shrink-0" />
                )}
                <span className="truncate">
                  {myStatusObj?.status === "WATCHLIST" ? "Auf Merkliste ✓" : "Merkliste"}
                </span>
              </button>

              <button
                type="button"
                onClick={handleOpenRecForm}
                className={`col-span-2 sm:col-span-1 sm:ml-auto min-h-[44px] sm:min-h-0 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
                  myRec
                    ? "bg-primary-soft text-primary-text border border-primary/40 hover:bg-primary/20"
                    : "bg-primary hover:bg-primary-hover text-primary-foreground"
                }`}
              >
                {myRec ? (
                  <>
                    <Pencil className="w-4 h-4 text-primary-text" />
                    <span>Empfehlung bearbeiten</span>
                  </>
                ) : (
                  <>
                    <MessageSquareQuote className="w-4 h-4" aria-hidden="true" />
                    <span>Freunden empfehlen</span>
                  </>
                )}
              </button>
            </div>

            {/* Quick Rating & Seasons Selector Drawer */}
            {showRatingSelector && (
              <div
                className={`p-4 mb-5 rounded-2xl border animate-in fade-in space-y-3 ${
                  isTv && ratingDrawerMode === "WATCHING"
                    ? "bg-cyan-500/10 border-cyan-500/35"
                    : "bg-emerald-500/10 border-emerald-500/30"
                }`}
              >
                {isTv && (
                  <TvStatusToggle
                    status={ratingDrawerMode}
                    onSelectWatched={() => setRatingDrawerMode("WATCHED")}
                    onSelectWatching={() => {
                      setRatingDrawerMode("WATCHING");
                      setShowTvSeasonEditor(true);
                    }}
                    className="rounded-xl bg-card border border-border max-w-sm"
                    buttonPaddingClass="py-1.5 px-3 rounded-lg"
                  />
                )}

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <span
                    className={`text-sm font-semibold tabular-nums ${
                      isTv && ratingDrawerMode === "WATCHING"
                        ? "text-cyan-700 dark:text-cyan-300"
                        : "text-emerald-700 dark:text-emerald-300"
                    }`}
                  >
                    {isTv && ratingDrawerMode === "WATCHING"
                      ? `Bisherige Bewertung bis zum aktuellen Stand (${userRatingInput}/10):`
                      : `Wie fandest du ${mediaNoun}? (${userRatingInput}/10)`}
                  </span>
                  <div className="grid grid-cols-5 sm:flex sm:items-center gap-1.5 sm:gap-1">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setUserRatingInput(num)}
                        className={`min-h-[44px] sm:min-h-0 h-11 sm:w-7 sm:h-7 rounded-lg text-xs font-bold transition cursor-pointer tabular-nums ${
                          userRatingInput === num
                            ? "bg-emerald-500 text-black scale-105"
                            : "bg-card border border-border text-muted-foreground hover:bg-secondary hover:text-foreground"
                        }`}
                      >
                        {num}
                      </button>
                    ))}
                  </div>
                </div>

                {/* TV Series Seasons Selector (Default: All) */}
                {isTv && (
                  <TvSeasonSelector
                    status={ratingDrawerMode}
                    totalSeasons={totalTvSeasons}
                    selectedSeasons={selectedTvSeasons}
                    showEditor={showTvSeasonEditor}
                    onToggleEditor={() => setShowTvSeasonEditor((prev) => !prev)}
                    onChangeSeasons={handleSeasonEditorChange}
                    containerClassName="rounded-xl bg-card border border-border"
                    gridColsClass="grid-cols-4 sm:grid-cols-6"
                  />
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border">
                  {myStatusObj?.status === "WATCHED" || myStatusObj?.status === "WATCHING" ? (
                    <button
                      type="button"
                      onClick={() => handleStatusChange("NONE")}
                      className="min-h-[44px] sm:min-h-0 text-xs text-rose-700 dark:text-rose-300 hover:bg-rose-500/10 px-3 py-1.5 rounded-lg transition flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>
                        {myStatusObj.status === "WATCHING"
                          ? "Von 'Schaue ich gerade' entfernen"
                          : "Von 'Gesehen' entfernen"}
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        handleStatusChange(isTv ? ratingDrawerMode : "WATCHED", undefined)
                      }
                      className="min-h-[44px] sm:min-h-0 text-xs text-muted-foreground hover:text-foreground transition cursor-pointer"
                    >
                      Ohne Note speichern
                    </button>
                  )}

                  <div className="flex items-center gap-2 ml-auto">
                    <button
                      type="button"
                      onClick={() => setShowRatingSelector(false)}
                      className="min-h-[44px] sm:min-h-0 text-xs text-muted-foreground hover:text-foreground px-3 py-1.5 cursor-pointer"
                    >
                      Abbrechen
                    </button>
                    <button
                      type="button"
                      disabled={isSavingStatus}
                      onClick={() =>
                        handleStatusChange(isTv ? ratingDrawerMode : "WATCHED", userRatingInput)
                      }
                      className={`min-h-[44px] sm:min-h-0 px-4 py-1.5 rounded-lg text-black text-xs font-bold disabled:opacity-50 transition flex items-center gap-1.5 cursor-pointer ${
                        isTv && ratingDrawerMode === "WATCHING"
                          ? "bg-cyan-400 hover:bg-cyan-300"
                          : "bg-emerald-500 hover:bg-emerald-400"
                      }`}
                    >
                      {isSavingStatus ? <span>Speichern...</span> : <span>Speichern</span>}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Recommendation Input Form */}
            {showRecForm && (
              <form
                onSubmit={handleRecSubmit}
                className="p-5 mb-5 rounded-2xl bg-muted/50 border border-primary/35 space-y-4 animate-in fade-in"
              >
                <div className="flex items-center justify-between">
                  <h4 className="text-base font-bold text-foreground flex items-center gap-2">
                    {myRec ? (
                      <>
                        <Pencil className="w-4 h-4 text-primary-text" />
                        Deine Empfehlung für {mediaNoun} bearbeiten
                      </>
                    ) : (
                      <>
                        <MessageSquareQuote className="w-4 h-4 text-primary-text" aria-hidden="true" />
                        Empfehlung für {mediaNoun} verfassen
                      </>
                    )}
                  </h4>
                  <button
                    type="button"
                    onClick={() => setShowRecForm(false)}
                    aria-label="Empfehlungsformular schließen"
                    className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                    Deine Bewertung: <span className="text-primary-text font-bold tabular-nums">{recRating}/10</span>
                  </label>
                  <div className="grid grid-cols-5 sm:flex sm:items-center gap-1.5">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setRecRating(num)}
                        className={`min-h-[44px] sm:min-h-0 sm:flex-1 py-2 sm:py-1.5 rounded-lg text-xs font-bold transition cursor-pointer tabular-nums ${
                          recRating === num
                            ? "bg-primary text-primary-foreground ring-2 ring-primary/40"
                            : "bg-card border border-border text-muted-foreground hover:bg-secondary hover:text-foreground"
                        }`}
                      >
                        {num}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Zielgruppe / Empfänger */}
                <div className="space-y-2.5 pt-1">
                  <div className="flex items-center justify-between gap-2">
                    <label className="block text-xs font-bold text-foreground">
                      Wem möchtest du diesen Titel empfehlen?
                    </label>
                    <span className="text-[11px] text-primary-text font-medium tabular-nums">
                      {recAudience === "ALL"
                        ? "An alle Freunde"
                        : selectedTargetGroups.length + selectedTargetFriends.length > 0
                        ? `${selectedTargetGroups.length + selectedTargetFriends.length} gewählt`
                        : "Bitte Empfänger wählen"}
                    </span>
                  </div>

                  {/* Mode Buttons */}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setRecAudience("ALL")}
                      className={`min-h-[44px] sm:min-h-0 p-2 rounded-xl text-xs font-bold border transition flex items-center justify-center gap-1.5 cursor-pointer ${
                        recAudience === "ALL"
                          ? "bg-primary-soft text-primary-text border-primary/40"
                          : "bg-card text-muted-foreground border-border hover:border-border-strong hover:text-foreground"
                      }`}
                    >
                      <Users className="w-3.5 h-3.5" />
                      <span>Alle Freunde (Feed)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setRecAudience("TARGETED")}
                      className={`min-h-[44px] sm:min-h-0 p-2 rounded-xl text-xs font-bold border transition flex items-center justify-center gap-1.5 cursor-pointer ${
                        recAudience === "TARGETED"
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-card text-muted-foreground border-border hover:border-border-strong hover:text-foreground"
                      }`}
                    >
                      <User className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Gruppe oder Freund(e)</span>
                    </button>
                  </div>

                  {/* Targeted Selector Chips */}
                  {recAudience === "TARGETED" && (
                    <div className="p-3 rounded-xl bg-card border border-border space-y-3 animate-in fade-in">
                      {/* CineCrew / Groups */}
                      {friendGroups.length > 0 && (
                        <div className="space-y-1.5">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-primary-text flex items-center gap-1">
                            <span>Filmabend-Gruppen (CineCrews):</span>
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {friendGroups.map((grp) => {
                              const active = selectedTargetGroups.includes(grp.id);
                              return (
                                <button
                                  key={grp.id}
                                  type="button"
                                  onClick={() => toggleTargetGroup(grp)}
                                  className={`min-h-[44px] sm:min-h-0 px-2.5 py-1 rounded-lg text-xs font-bold border transition flex items-center gap-1.5 cursor-pointer ${
                                    active
                                      ? "bg-primary text-primary-foreground border-primary font-extrabold"
                                      : "bg-muted text-foreground border-border hover:border-primary/50"
                                  }`}
                                >
                                  <span>{grp.emoji}</span>
                                  <span>@{grp.name}</span>
                                  {active && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Friends */}
                      {communityData.friends.length > 0 && (
                        <div className="space-y-1.5">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-primary-text flex items-center gap-1">
                            <span>👤 Spezifische Freunde:</span>
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {communityData.friends
                              .filter((f) => !isMe(f.id, f.name, f.email))
                              .map((f) => {
                                const active = selectedTargetFriends.some(
                                  (tf) => tf.id === f.id || tf.name.toLowerCase() === f.name.toLowerCase()
                                );
                                return (
                                  <button
                                    key={f.id}
                                    type="button"
                                    onClick={() => toggleTargetFriend(f)}
                                    className={`min-h-[44px] sm:min-h-0 px-2.5 py-1 rounded-lg text-xs font-bold border transition flex items-center gap-1.5 cursor-pointer ${
                                      active
                                        ? "bg-primary text-primary-foreground border-primary font-extrabold"
                                        : "bg-muted text-foreground border-border hover:border-primary/50"
                                    }`}
                                  >
                                    <span>@{f.name}</span>
                                    {active && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                                  </button>
                                );
                              })}
                          </div>
                        </div>
                      )}

                      {/* Or custom name input */}
                      <div className="pt-1 flex items-center gap-2">
                        <input
                          type="text"
                          value={customTargetInput}
                          onChange={(e) => setCustomTargetInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              addCustomTarget();
                            }
                          }}
                          placeholder="Weiteren Freund per Name hinzufügen..."
                          className="flex-1 px-3 py-1.5 rounded-lg bg-input border border-border text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary"
                        />
                        <button
                          type="button"
                          onClick={addCustomTarget}
                          disabled={!customTargetInput.trim()}
                          className="min-h-[44px] sm:min-h-0 px-3 py-1.5 rounded-lg bg-muted hover:bg-secondary text-foreground border border-border text-xs font-bold transition disabled:opacity-40 cursor-pointer"
                        >
                          + Hinzufügen
                        </button>
                      </div>

                      {/* Selected recipient summary chips */}
                      {selectedTargetGroups.length + selectedTargetFriends.length > 0 && (
                        <div className="pt-1 text-[11px] text-muted-foreground flex flex-wrap items-center gap-1.5">
                          <span className="font-semibold text-muted-foreground">Geht an:</span>
                          {selectedTargetGroups.map((gId) => {
                            const grp = friendGroups.find((g) => g.id === gId);
                            return (
                              <span
                                key={gId}
                                className="px-2 py-0.5 rounded-md bg-primary-soft text-primary-text border border-primary/30 font-bold"
                              >
                                {grp?.emoji} @{grp?.name}
                              </span>
                            );
                          })}
                          {selectedTargetFriends.map((f) => (
                            <span
                              key={f.id}
                              className="px-2 py-0.5 rounded-md bg-primary-soft text-primary-text border border-primary/30 font-bold"
                            >
                              @{f.name}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                    Warum müssen deine Freunde {mediaNoun} sehen?{" "}
                    <span className="text-muted-foreground font-normal text-[11px]">(optional)</span>
                  </label>
                  <textarea
                    value={recComment}
                    onChange={(e) => setRecComment(e.target.value)}
                    rows={3}
                    placeholder={
                      isTv
                        ? "Optional: z. B. Überragende Charakterentwicklung und Spannung von Folge zu Folge!"
                        : "Optional: z. B. Überragende Schauspieler und ein Twist am Ende, den man nie kommen sieht!"
                    }
                    className="w-full bg-input border border-border rounded-xl p-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                    Genre & Tags wählen:
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      "💥 Action",
                      "😂 Comedy",
                      "🩸 Horror",
                      "🎭 Drama",
                      "🚀 Sci-Fi",
                      "😱 Thriller",
                      "🤯 Mindfuck",
                      "🔥 Absolutes Muss",
                      "🏆 Oscar-Meisterwerk",
                      "🍿 Popcorn-Kino",
                      "😭 Zieht Taschentücher",
                    ].map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleTag(tag)}
                        className={`min-h-[44px] sm:min-h-0 px-2.5 py-1 rounded-lg text-xs font-medium border transition cursor-pointer ${
                          recTags.includes(tag)
                            ? "bg-primary-soft text-primary-text border-primary/40"
                            : "bg-card text-muted-foreground border-border hover:border-border-strong hover:text-foreground"
                        }`}
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                  {myRec ? (
                    <button
                      type="button"
                      onClick={handleDeleteMyRec}
                      disabled={submittingRec}
                      className="min-h-[44px] sm:min-h-0 px-3 py-1.5 rounded-xl text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-500/10 border border-rose-500/30 transition flex items-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Empfehlung entfernen</span>
                    </button>
                  ) : (
                    <div />
                  )}

                  <div className="flex items-center gap-2 ml-auto">
                    <button
                      type="button"
                      onClick={() => {
                        setShowRecForm(false);
                        setRecAudience("ALL");
                        setSelectedTargetGroups([]);
                        setSelectedTargetFriends([]);
                        setCustomTargetInput("");
                      }}
                      className="min-h-[44px] sm:min-h-0 px-4 py-2 rounded-xl text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      Abbrechen
                    </button>
                    <button
                      type="submit"
                      disabled={
                        submittingRec ||
                        (recAudience === "TARGETED" &&
                          selectedTargetGroups.length === 0 &&
                          selectedTargetFriends.length === 0)
                      }
                      className="min-h-[44px] sm:min-h-0 px-5 py-2 rounded-xl text-xs font-bold bg-primary hover:bg-primary-hover text-primary-foreground transition disabled:opacity-50 cursor-pointer"
                    >
                      {submittingRec
                        ? "Wird gespeichert..."
                        : myRec
                        ? "Änderungen speichern"
                        : recAudience === "TARGETED" && selectedTargetGroups.length > 0 && selectedTargetFriends.length === 0
                        ? `🎯 An @${friendGroups.find((g) => g.id === selectedTargetGroups[0])?.name || "Gruppe"} empfehlen`
                        : recAudience === "TARGETED" && selectedTargetFriends.length > 0 && selectedTargetGroups.length === 0
                        ? `🎯 An ${selectedTargetFriends.length === 1 ? `@${selectedTargetFriends[0].name}` : `${selectedTargetFriends.length} Freunde`} empfehlen`
                        : recAudience === "TARGETED" && selectedTargetGroups.length + selectedTargetFriends.length > 0
                        ? `🎯 An Auswahl (${selectedTargetGroups.length + selectedTargetFriends.length}) empfehlen`
                        : "Jetzt für Freunde teilen"}
                    </button>
                  </div>
                </div>
              </form>
            )}

            {/* Content Tabs Switcher & Global Filter Toggle */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-border mb-6 gap-2">
              <div className="flex items-center gap-0.5 sm:gap-1 overflow-x-auto no-scrollbar">
                <button
                  type="button"
                  onClick={() => setActiveTab("de")}
                  className={`min-h-[44px] sm:min-h-0 flex items-center gap-1.5 px-3 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm font-semibold border-b-2 transition whitespace-nowrap cursor-pointer ${
                    activeTab === "de"
                      ? "border-primary text-primary-text"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <span>🇩🇪</span>
                  <span>Deutschland</span>
                  {displayedFlatrateDE.length > 0 && (
                    <span className="text-[10px] bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 px-1.5 py-0.2 rounded font-bold tabular-nums">
                      {displayedFlatrateDE.length}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("vpn")}
                  className={`min-h-[44px] sm:min-h-0 flex items-center gap-1.5 px-3 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm font-semibold border-b-2 transition whitespace-nowrap cursor-pointer ${
                    activeTab === "vpn"
                      ? "border-primary text-primary-text"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Globe2 className="w-3.5 h-3.5" />
                  <span>VPN</span>
                  <span className="text-[10px] bg-primary-soft text-primary-text px-1.5 py-0.2 rounded font-mono font-bold tabular-nums">
                    {onlyMySubs ? displayedVpnProviders.length : rawVpnProviders.length}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("friends")}
                  className={`min-h-[44px] sm:min-h-0 flex items-center gap-1.5 px-3 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm font-semibold border-b-2 transition whitespace-nowrap cursor-pointer ${
                    activeTab === "friends"
                      ? "border-rose-600 dark:border-rose-400 text-rose-700 dark:text-rose-300"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Freunde</span>
                  {allRecs.length > 0 && (
                    <span className="text-[10px] bg-rose-500/15 text-rose-700 dark:text-rose-300 px-1.5 py-0.2 rounded font-bold tabular-nums">
                      {allRecs.length}
                    </span>
                  )}
                </button>
              </div>

              {/* Fast Toggle Filter */}
              {(activeTab === "de" || activeTab === "vpn") && (
                <div className="flex items-center gap-2 pb-2 sm:pb-0 flex-shrink-0">
                  <button
                    type="button"
                    onClick={toggleOnlyMySubs}
                    className={`min-h-[44px] sm:min-h-0 flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                      onlyMySubs
                        ? "bg-primary-soft border-primary/50 text-primary-text"
                        : "bg-muted border-border text-muted-foreground hover:text-foreground"
                    }`}
                    title="Schaltet zwischen 'Nur meine Abos' und 'Alle Anbieter' um"
                  >
                    <Filter className="w-3.5 h-3.5" />
                    <span>Nur meine Abos</span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-black uppercase ${
                        onlyMySubs ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"
                      }`}
                    >
                      {onlyMySubs ? "AN" : "AUS"}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={openSubscriptions}
                    aria-label={`Streaming-Abos anpassen (${userSubscriptions.length} aktiv)`}
                    className="min-h-[44px] sm:min-h-0 px-2 sm:px-0 text-xs text-muted-foreground hover:text-primary-text underline whitespace-nowrap cursor-pointer tabular-nums"
                  >
                    ({userSubscriptions.length})
                  </button>
                </div>
              )}
            </div>

            {/* TAB 1: Deutschland Streaming (standardmäßig zuerst) */}
            {activeTab === "de" && (
              <div className="space-y-6 pb-8">
                {/* Status notice when filter is active */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground tabular-nums">
                  <span>
                    {onlyMySubs
                      ? `Filter aktiv: Nur deine hinterlegten Abos (${userSubscriptions.length} gewählt)`
                      : "Alle in Deutschland verfügbaren Anbieter (Flatrate, Free, Leihen & Kaufen)"}
                  </span>
                  {onlyMySubs && hiddenDECount > 0 && (
                    <button
                      type="button"
                      onClick={() => setOnlyMySubs(false)}
                      className="min-h-[44px] sm:min-h-0 text-primary-text hover:underline font-medium whitespace-nowrap cursor-pointer"
                    >
                      {hiddenDECount} weitere Anbieter anzeigen
                    </button>
                  )}
                </div>

                {/* Flatrate */}
                <div>
                  <h4 className="text-sm font-bold text-muted-foreground uppercase tracking-wider mb-3">
                    Abo-Flatrates (In Deutschland kostenlos streamen)
                  </h4>
                  {displayedFlatrateDE.length > 0 ? (
                    <div className="flex flex-wrap gap-3">
                      {displayedFlatrateDE.map((p) => renderDeProviderChip(p, true))}
                    </div>
                  ) : (
                    <div className="p-4 rounded-2xl bg-muted/40 border border-border space-y-3">
                      <p className="text-xs text-muted-foreground">
                        {details?.isUpcoming
                          ? `${mediaNoun} ist noch nicht erschienen und kann daher aktuell noch nirgendwo gestreamt werden. Setze ihn auf deine Merkliste, um den Release nicht zu verpassen!`
                          : onlyMySubs
                          ? `In deinen ausgewählten Streaming-Abos läuft ${mediaNoun} in Deutschland aktuell nicht als Flatrate.`
                          : `Aktuell in Deutschland in keinem Streaming-Abo enthalten.`}
                      </p>

                      {/* VPN suggestion banner if available abroad on user's subs */}
                      {myVpnMatches.length > 0 && (
                        <div className="p-3.5 rounded-xl bg-primary-soft border border-primary/35 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5">
                            <span className="text-2xl">🌐</span>
                            <div>
                              <p className="text-xs font-bold text-primary-text">
                                Aber per VPN auf deinen Abos streambar!
                              </p>
                              <p className="text-[11px] text-muted-foreground">
                                Verfügbar auf {myVpnMatches.map((m) => m.providerName).join(", ")} im Ausland (z. B. {myVpnMatches[0]?.countries.slice(0, 3).map((c) => c.flag + " " + c.name).join(", ")}).
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setActiveTab("vpn")}
                            className="min-h-[44px] sm:min-h-0 px-3 py-1.5 rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground text-xs font-bold transition flex-shrink-0 cursor-pointer"
                          >
                            Zum VPN-Finder →
                          </button>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {onlyMySubs && (
                          <button
                            type="button"
                            onClick={() => setOnlyMySubs(false)}
                            className="min-h-[44px] sm:min-h-0 text-xs font-semibold text-primary-text hover:underline cursor-pointer"
                          >
                            Alle Anbieter anzeigen (Filter temporär ausschalten)
                          </button>
                        )}
                        <span className="text-border-strong text-xs">•</span>
                        <button
                          type="button"
                          onClick={openSubscriptions}
                          className="min-h-[44px] sm:min-h-0 text-xs text-muted-foreground hover:text-foreground underline cursor-pointer tabular-nums"
                        >
                          Meine Abos anpassen ({userSubscriptions.length})
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Free / Mediatheken */}
                {displayedFreeDE.length > 0 && (
                  <div>
                    <h4 className="text-sm font-bold text-muted-foreground uppercase tracking-wider mb-3">
                      Kostenlos mit Werbung / Mediathek
                    </h4>
                    <div className="flex flex-wrap gap-3">
                      {displayedFreeDE.map((p) => renderDeProviderChip(p, false))}
                    </div>
                  </div>
                )}

                {/* Rent / Buy */}
                {(!onlyMySubs || showRentBuyManually) && (
                  <div className="pt-2 border-t border-border">
                    <h4 className="text-sm font-bold text-muted-foreground uppercase tracking-wider mb-3">
                      Leihen & Kaufen
                    </h4>
                    {rawRentDE.length > 0 ? (
                      <div className="flex flex-wrap gap-2.5">
                        {rawRentDE.map((p) => (
                          <div
                            key={p.provider_id}
                            className="flex items-center gap-2 p-1.5 pr-3 rounded-xl bg-muted/40 border border-border text-xs text-foreground"
                          >
                            <Image
                              src={`https://image.tmdb.org/t/p/w92${p.logo_path}`}
                              alt={p.provider_name}
                              width={22}
                              height={22}
                              className="rounded"
                            />
                            <span>{p.provider_name}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground">Keine Kauf- oder Leihanbieter gefunden.</p>
                    )}
                  </div>
                )}

                {/* Optional toggle for Rent & Buy when filter is ON */}
                {onlyMySubs && !showRentBuyManually && (rawRentDE.length > 0 || rawBuyDE.length > 0) && (
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => setShowRentBuyManually(true)}
                      className="min-h-[44px] sm:min-h-0 text-xs text-muted-foreground hover:text-foreground flex items-center gap-1.5 transition cursor-pointer tabular-nums"
                    >
                      <span>🛒 {rawRentDE.length + rawBuyDE.length} Kauf- & Leihanbieter anzeigen</span>
                    </button>
                  </div>
                )}

                {/* Source & JustWatch verification footer */}
                <div className="pt-3 border-t border-border/70 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
                  <span className="tabular-nums">
                    {details?.watchProvidersDE?.source === "streaming_availability"
                      ? `Verifiziert${
                          details.watchProvidersDE.verifiedAt
                            ? ` (Stand: ${formatShortDeDate(details.watchProvidersDE.verifiedAt)})`
                            : ""
                        } · Streaming Availability API`
                      : "Quelle: TMDB / JustWatch (Katalogwechsel können leicht verzögert sein)"}
                  </span>
                  <a
                    href={`https://www.justwatch.com/de/Suche?q=${encodeURIComponent(details?.title || media.title || "")}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1 text-primary-text hover:underline font-medium whitespace-nowrap"
                  >
                    <span>Auf JustWatch gegenprüfen</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            )}

            {/* TAB 2: Global VPN Finder */}
            {activeTab === "vpn" && (
              <div className="space-y-6 pb-8">
                {/* Info banner & subscription filter */}
                <div className="p-4 rounded-2xl bg-muted/50 border border-border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div className="text-xs text-muted-foreground">
                    <p className="font-semibold text-foreground text-sm mb-0.5">
                      🌐 Weltweite Streaming-Flatrates via VPN
                    </p>
                    Wenn {mediaNoun} in Deutschland nicht im Abo läuft, kannst du dich mit einem VPN
                    (z. B. Japan 🇯🇵 oder UK 🇬🇧) verbinden und direkt streamen.
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={toggleOnlyMySubs}
                      className={`min-h-[44px] sm:min-h-0 flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer tabular-nums ${
                        onlyMySubs
                          ? "bg-primary-soft border-primary/50 text-primary-text"
                          : "bg-card border-border text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <Filter className="w-3.5 h-3.5" />
                      <span>Nur meine Abos ({userSubscriptions.length})</span>
                      <span
                        className={`text-[10px] px-1 rounded font-bold ${
                          onlyMySubs
                            ? "bg-primary text-primary-foreground"
                            : "bg-secondary text-muted-foreground"
                        }`}
                      >
                        {onlyMySubs ? "AN" : "AUS"}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={openSubscriptions}
                      className="min-h-[44px] sm:min-h-0 text-xs text-muted-foreground hover:text-primary-text underline cursor-pointer"
                    >
                      Abos anpassen
                    </button>
                  </div>
                </div>

                {/* List of VPN Providers */}
                {displayedVpnProviders.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {displayedVpnProviders.map((provider) => {
                      const isMySub = userSubscriptions.includes(provider.normalizedKey);
                      return (
                        <div
                          key={provider.normalizedKey}
                          className={`p-4 rounded-2xl border transition relative overflow-hidden ${
                            isMySub
                              ? "bg-primary-soft/35 border-primary/45"
                              : "bg-muted/40 border-border"
                          }`}
                        >
                          {isMySub && (
                            <div className="absolute top-0 right-0 bg-primary text-primary-foreground text-[10px] font-bold px-2.5 py-0.5 rounded-bl-lg uppercase tracking-wider">
                              Dein Abo ✓
                            </div>
                          )}

                          <div className="flex items-center gap-3 mb-3">
                            {provider.logoPath ? (
                              <Image
                                src={`https://image.tmdb.org/t/p/w92${provider.logoPath}`}
                                alt={provider.providerName}
                                width={36}
                                height={36}
                                className="rounded-xl shadow-xs"
                              />
                            ) : (
                              <div className="w-9 h-9 rounded-xl bg-muted border border-border flex items-center justify-center text-xs font-bold text-foreground">
                                {provider.providerName.slice(0, 2)}
                              </div>
                            )}
                            <div>
                              <h4 className="text-foreground font-bold text-base">
                                {provider.providerName}
                              </h4>
                              <p className="text-xs text-muted-foreground tabular-nums">
                                In {provider.countries.length}{" "}
                                {provider.countries.length === 1 ? "Land" : "Ländern"} im
                                Flatrate-Stream
                              </p>
                            </div>
                          </div>

                          {/* Country Flags & Pills */}
                          <div className="flex flex-wrap gap-1.5 mt-2">
                            {provider.countries.map((c) => (
                              <span
                                key={c.code}
                                title={c.name}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs bg-card border border-border text-foreground"
                              >
                                <span className="text-sm">{c.flag}</span>
                                <span className="font-medium">{c.name}</span>
                              </span>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-8 text-center text-muted-foreground rounded-2xl bg-muted/40 border border-border space-y-3">
                    <p className="text-sm font-semibold text-foreground">
                      {onlyMySubs
                        ? `Kein weltweiter VPN-Stream bei deinen ausgewählten Abos gefunden.`
                        : "Für diesen Titel wurden keine globalen Flatrate-Streams gefunden."}
                    </p>
                    {onlyMySubs && rawVpnProviders.length > 0 && (
                      <p className="text-xs text-muted-foreground max-w-md mx-auto tabular-nums">
                        {rawVpnProviders.length} andere weltweite Anbieter haben {mediaNoun} im Stream.
                      </p>
                    )}
                    {onlyMySubs && rawVpnProviders.length > 0 && (
                      <div className="pt-2">
                        <button
                          type="button"
                          onClick={() => setOnlyMySubs(false)}
                          className="min-h-[44px] sm:min-h-0 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground text-xs font-bold transition cursor-pointer tabular-nums"
                        >
                          Alle weltweiten Anbieter anzeigen ({rawVpnProviders.length})
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: Friends & Recommendations */}
            {activeTab === "friends" && (
              <div className="space-y-6 pb-8">
                {/* Friends currently watching (TV Series only) */}
                {isTv && allWatching.length > 0 && (
                  <div className="p-4 rounded-2xl bg-cyan-500/10 border border-cyan-500/30">
                    <h5 className="text-xs font-bold uppercase tracking-wider text-cyan-700 dark:text-cyan-300 mb-2.5 flex items-center gap-1.5 tabular-nums">
                      <Tv className="w-3.5 h-3.5" /> Schaut gerade ({allWatching.length})
                    </h5>
                    {renderStatusUserList({
                      myItem: myWatching,
                      otherItems: otherFriendsWatching,
                      myLabel: "Du (Schaust gerade)",
                      myRowClass: "border-cyan-500/25 text-cyan-700 dark:text-cyan-300",
                      myBadgeClass: "bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-500/30",
                      otherLinkHoverClass: "hover:text-cyan-700 dark:hover:text-cyan-300",
                      otherBadgeClass: "bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-500/30",
                    })}
                  </div>
                )}

                {/* Friends who watched / watchlist */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl bg-muted/40 border border-border">
                    <h5 className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 mb-2 flex items-center gap-1.5 tabular-nums">
                      <Check className="w-3.5 h-3.5" /> Bereits gesehen ({allWatched.length})
                    </h5>
                    {allWatched.length > 0 ? (
                      renderStatusUserList({
                        myItem: myWatched,
                        otherItems: otherFriendsWatched,
                        myLabel: "Du (Selbst gesehen)",
                        myRowClass: "border-emerald-500/25 text-emerald-700 dark:text-emerald-300",
                        myBadgeClass: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
                        otherLinkHoverClass: "hover:text-primary-text",
                        otherBadgeClass: "bg-card text-muted-foreground border-border",
                      })
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        Noch kein Freund hat {mediaNoun} als gesehen markiert.
                      </p>
                    )}
                  </div>

                  <div className="p-4 rounded-2xl bg-muted/40 border border-border">
                    <h5 className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 mb-2 flex items-center gap-1.5 tabular-nums">
                      <Check className="w-3.5 h-3.5" /> Auf der Merkliste ({otherFriendsWatchlist.length + (myStatusObj?.status === "WATCHLIST" ? 1 : 0)})
                    </h5>
                    {myStatusObj?.status === "WATCHLIST" || otherFriendsWatchlist.length > 0 ? (
                      <div className="space-y-2">
                        {myStatusObj?.status === "WATCHLIST" && (
                          <div className="text-sm py-1.5 border-b border-emerald-500/25 text-emerald-700 dark:text-emerald-300 font-semibold flex items-center gap-1.5">
                            <Check className="w-3.5 h-3.5" />
                            <span>Auf deiner Merkliste gespeichert</span>
                          </div>
                        )}
                        {otherFriendsWatchlist.map((fw) => (
                          <div
                            key={fw.id}
                            className="text-sm py-1 border-b border-border/60 last:border-0 text-foreground"
                          >
                            <Link
                              href={`/friends/${encodeURIComponent(fw.userId || fw.userName)}`}
                              onClick={onClose}
                              className="text-primary-text hover:underline font-medium"
                              title={`Profil von ${fw.userName} aufrufen`}
                            >
                              {fw.userName}
                            </Link>{" "}
                            möchte {isTv ? "diese Serie" : "diesen Film"} schauen
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground">Noch auf keiner Freundes-Watchlist.</p>
                    )}
                  </div>
                </div>

                {/* Recommendations Feed */}
                <div>
                  <div className="flex items-center justify-between mb-4 gap-2">
                    <h4 className="text-base font-bold text-foreground flex items-center gap-2 tabular-nums">
                      <MessageSquareQuote className="w-4 h-4 text-primary-text" aria-hidden="true" />
                      Empfehlungen & Meinungen ({allRecs.length})
                    </h4>
                    <button
                      type="button"
                      onClick={() => setShowRecForm(true)}
                      className="min-h-[44px] sm:min-h-0 text-xs font-semibold text-primary-text hover:underline cursor-pointer"
                    >
                      + Eigene Empfehlung schreiben
                    </button>
                  </div>

                  {allRecs.length > 0 ? (
                    <div className="space-y-4">
                      {allRecs.map((rec) => {
                        const isMine = isMe(rec.userId, rec.userName, (rec as any).userEmail);
                        const isUpvoted = rec.upvoterIds.includes(myUserId || "");
                        return (
                          <div
                            key={rec.id}
                            className={`p-4 rounded-2xl border space-y-2.5 ${
                              isMine
                                ? "bg-primary-soft/35 border-primary/35"
                                : "bg-muted/40 border-border"
                            }`}
                          >
                            <div className="flex flex-wrap items-start sm:items-center justify-between gap-2">
                              <Link
                                href={isMine ? "/profile" : `/friends/${encodeURIComponent(rec.userId || rec.userName)}`}
                                onClick={onClose}
                                className="flex items-start sm:items-center gap-2.5 group hover:opacity-90 transition-opacity min-w-0 flex-1"
                                title={isMine ? "Dein Profil aufrufen" : `Profil von ${rec.userName} aufrufen`}
                              >
                                <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground font-bold flex items-center justify-center text-xs group-hover:ring-2 group-hover:ring-primary transition-all flex-shrink-0">
                                  {rec.userName.slice(0, 1)}
                                </div>
                                <div className="min-w-0 flex flex-wrap items-center gap-1.5">
                                  <span className="text-sm font-bold text-foreground group-hover:text-primary-text transition-colors">{rec.userName}</span>
                                  {isMine && (
                                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-primary-soft text-primary-text font-bold border border-primary/30">
                                      Du
                                    </span>
                                  )}
                                  {rec.targetNames && rec.targetNames.length > 0 ? (
                                    <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-md bg-primary-soft text-primary-text font-bold border border-primary/30">
                                      <MessageSquareQuote className="w-2.5 h-2.5 text-primary-text flex-shrink-0" aria-hidden="true" />
                                      <span>
                                        {rec.targetNames.some((t) => t.startsWith("@"))
                                          ? `Für ${rec.targetNames.join(", ")}`
                                          : isMine
                                          ? `An ${rec.targetNames.join(", ")}`
                                          : "Speziell für dich"}
                                      </span>
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-md bg-card text-muted-foreground border border-border">
                                      <Users className="w-2.5 h-2.5 text-muted-foreground flex-shrink-0" />
                                      <span>Alle Freunde</span>
                                    </span>
                                  )}
                                  <span className="text-[11px] text-muted-foreground tabular-nums">
                                    {new Date(rec.createdAt).toLocaleDateString("de-DE")}
                                  </span>
                                </div>
                              </Link>
                              <div className="flex items-center gap-2 flex-shrink-0">
                                <div className="flex items-center gap-1 text-primary-text font-extrabold text-sm bg-primary-soft px-2.5 py-1 rounded-lg border border-primary/25 tabular-nums">
                                  <Star className="w-3.5 h-3.5 fill-current" />
                                  {rec.rating}/10
                                </div>
                                {isMine && (
                                  <div className="flex items-center gap-1.5 sm:gap-0.5">
                                    <button
                                      type="button"
                                      onClick={handleOpenRecForm}
                                      aria-label="Empfehlung bearbeiten"
                                      className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 flex items-center justify-center p-2 sm:p-1.5 rounded-lg text-muted-foreground hover:text-primary-text hover:bg-secondary transition cursor-pointer"
                                      title="Empfehlung bearbeiten"
                                    >
                                      <Pencil className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={handleDeleteMyRec}
                                      aria-label="Empfehlung entfernen"
                                      className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 flex items-center justify-center p-2 sm:p-1.5 rounded-lg text-muted-foreground hover:text-rose-700 dark:hover:text-rose-300 hover:bg-rose-500/10 transition cursor-pointer"
                                      title="Empfehlung entfernen"
                                    >
                                      <Trash2 className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>

                            {rec.comment ? (
                              <p className="text-sm text-foreground leading-relaxed">{rec.comment}</p>
                            ) : null}

                            {rec.tags.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 pt-1">
                                {rec.tags.map((tag) => (
                                  <span
                                    key={tag}
                                    className="px-2 py-0.5 rounded text-[11px] bg-card text-foreground border border-border"
                                  >
                                    {tag}
                                  </span>
                                ))}
                              </div>
                            )}

                            <div className="flex items-center justify-between pt-2 border-t border-border">
                              <button
                                type="button"
                                onClick={() => toggleModalThread(rec.id)}
                                className={`min-h-[44px] sm:min-h-0 flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold border transition cursor-pointer tabular-nums ${
                                  (rec.replies && rec.replies.length > 0) || openModalThreadIds.has(rec.id)
                                    ? "bg-primary-soft text-primary-text border-primary/35"
                                    : "bg-card text-muted-foreground border-border hover:text-foreground"
                                }`}
                              >
                                <MessageSquare className="w-3.5 h-3.5" />
                                <span>
                                  {rec.replies && rec.replies.length > 0
                                    ? `${rec.replies.length} ${rec.replies.length === 1 ? "Antwort" : "Antworten"}`
                                    : "Antworten"}
                                </span>
                              </button>

                              <button
                                type="button"
                                onClick={() => upvoteRecommendation(rec.id)}
                                className={`min-h-[44px] sm:min-h-0 flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold border transition cursor-pointer tabular-nums ${
                                  isUpvoted
                                    ? "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30"
                                    : "bg-card text-muted-foreground border-border hover:text-foreground"
                                }`}
                              >
                                <ThumbsUp className="w-3.5 h-3.5" />
                                <span>Hilfreich ({rec.upvoterIds.length})</span>
                              </button>
                            </div>

                            {openModalThreadIds.has(rec.id) && (
                              <RecommendationThread
                                recommendationId={rec.id}
                                recAuthorName={rec.userName}
                                recAuthorId={rec.userId}
                                replies={rec.replies}
                                onClose={() => toggleModalThread(rec.id)}
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="p-8 text-center rounded-2xl bg-muted/40 border border-border">
                      <p className="text-sm text-muted-foreground mb-3">
                        Noch keine Empfehlung für diesen Titel. Sei der Erste, der {mediaNoun} den
                        Freunden ans Herz legt!
                      </p>
                      <button
                        type="button"
                        onClick={() => setShowRecForm(true)}
                        className="min-h-[44px] sm:min-h-0 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground text-xs font-bold transition cursor-pointer"
                      >
                        Jetzt empfehlen
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Overview & Crew */}
            <div className="border-t border-border pt-6 pb-8 space-y-4">
              {/* Recommendation Reason Banner if present */}
              {(media as any).reasons && (media as any).reasons.length > 0 && (
                <div
                  className={`p-4 rounded-2xl border text-xs leading-relaxed space-y-2 ${
                    (media as any).isComboMatch
                      ? "bg-primary-soft border-primary/45 text-foreground"
                      : "bg-emerald-500/10 border-emerald-500/30 text-foreground"
                  }`}
                >
                  <div className="font-bold flex items-center gap-1.5 text-sm text-foreground">
                    <span>
                      {(media as any).isComboMatch
                        ? "🔥 Dein Kombi-Match"
                        : "✨ Warum für dich empfohlen?"}
                    </span>
                  </div>
                  <p className="font-medium text-foreground text-xs sm:text-sm">
                    {(media as any).reasons[0]}
                  </p>
                  {(media as any).seedTitles && (media as any).seedTitles.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px] text-muted-foreground">
                      <span>Basiert auf deinen Favoriten:</span>
                      {(media as any).seedTitles.map((st: string, idx: number) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 rounded-lg bg-card border border-border text-primary-text font-semibold"
                        >
                          ✓ {st}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div>
                <h4 className="text-sm font-bold text-muted-foreground uppercase tracking-wider mb-2">
                  Handlung
                </h4>
                <p className="text-sm text-foreground leading-relaxed">
                  {details?.overview || "Keine Inhaltsangabe verfügbar."}
                </p>
              </div>

              {details?.director && (
                <div className="text-xs text-muted-foreground flex items-center gap-1.5">
                  <span className="font-semibold text-foreground">Regie:</span>
                  <Link
                    href={`/search?director=${encodeURIComponent(details.director)}`}
                    onClick={onClose}
                    className="text-primary-text hover:underline font-medium"
                    title={`Weitere Filme von ${details.director} in der Extended Search suchen`}
                  >
                    {details.director}
                  </Link>
                </div>
              )}

              {details?.cast && details.cast.length > 0 && (
                <div>
                  <h5 className="text-xs font-bold text-muted-foreground mb-2">Besetzung:</h5>
                  <div className="flex flex-wrap gap-2 text-xs text-foreground">
                    {details.cast.map((actor) => (
                      <Link
                        key={actor.id}
                        href={`/person/${actor.id}`}
                        onClick={onClose}
                        title={`Schauspieler-Profil von ${actor.name} ansehen`}
                        className="min-h-[44px] sm:min-h-0 bg-muted/60 hover:bg-secondary hover:border-primary/45 hover:text-primary-text px-2.5 py-1 rounded-lg border border-border transition group inline-flex items-center gap-1"
                      >
                        <span className="font-medium group-hover:text-primary-text">{actor.name}</span>
                        {actor.character && (
                          <span className="text-muted-foreground">({actor.character})</span>
                        )}
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Franchise & Sequel Collection */}
              {details?.collection && details.collection.parts.length > 1 && (
                <div id="franchise-collection" className="border-t border-border pt-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-primary-text mb-1">
                        <Layers className="w-3.5 h-3.5" />
                        <span>Filmreihe & Fortsetzungen</span>
                      </div>
                      <h4 className="text-lg sm:text-xl font-black text-foreground">
                        {details.collection.name}
                      </h4>
                      {details.collection.overview && (
                        <p className="text-xs text-muted-foreground max-w-2xl mt-1 leading-relaxed">
                          {details.collection.overview}
                        </p>
                      )}
                    </div>
                    <span className="self-start sm:self-auto px-3 py-1 rounded-xl bg-muted border border-border text-xs font-bold text-foreground tabular-nums">
                      {details.collection.parts.length} Teile chronologisch
                    </span>
                  </div>

                  {/* Grid of Parts in this franchise */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5 pt-1">
                    {details.collection.parts.map((part, index) => {
                      const isCurrent = part.id === media.id;
                      const partStatus = communityData.mediaStatuses.find(
                        (m) => m.tmdbId === part.id && m.mediaType === "movie"
                      );
                      const isWatched = partStatus?.status === "WATCHED";

                      return (
                        <button
                          key={part.id}
                          type="button"
                          disabled={isCurrent}
                          aria-current={isCurrent ? "true" : undefined}
                          onClick={() => {
                            if (!isCurrent) {
                              openMediaModal({
                                id: part.id,
                                mediaType: "movie",
                                title: part.title,
                                posterPath: part.posterPath,
                              });
                            }
                          }}
                          className={`group/part relative rounded-2xl overflow-hidden bg-card border transition-all duration-300 flex flex-col text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                            isCurrent
                              ? "border-primary ring-2 ring-primary/35 cursor-default"
                              : "border-border hover:border-primary/50 [@media(hover:hover)]:hover:-translate-y-1 cursor-pointer shadow-sm hover:shadow-md"
                          }`}
                        >
                          {/* Poster */}
                          <div className="relative aspect-[2/3] w-full bg-muted">
                            {part.posterPath ? (
                              <Image
                                src={`https://image.tmdb.org/t/p/w342${part.posterPath}`}
                                alt={part.title}
                                fill
                                sizes="200px"
                                className="object-cover group-hover/part:scale-105 transition duration-500 ease-out"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                                <Film className="w-8 h-8" />
                              </div>
                            )}

                            {/* Part # Badge */}
                            <div className="absolute top-2 left-2 px-2 py-0.5 rounded-lg bg-black/80 backdrop-blur-md text-amber-300 font-black text-xs border border-white/10 shadow tabular-nums">
                              Teil {index + 1}
                            </div>

                            {/* Current Film Badge */}
                            {isCurrent && (
                              <div className="absolute bottom-2 left-2 right-2 px-2 py-1 rounded-lg bg-primary text-primary-foreground font-black text-[11px] text-center shadow">
                                Gerade geöffnet
                              </div>
                            )}

                            {/* Watched Badge */}
                            {!isCurrent && isWatched && (
                              <div className="absolute top-2 right-2 px-1.5 py-0.5 rounded-md bg-emerald-500 text-black font-bold text-[10px] shadow flex items-center gap-0.5">
                                <Check className="w-3 h-3 stroke-[3]" />
                                <span>Gesehen</span>
                              </div>
                            )}

                            {/* Upcoming Badge */}
                            {part.isUpcoming && (
                              <div className="absolute top-2 right-2 px-1.5 py-0.5 rounded-md bg-primary text-primary-foreground font-black text-[9px] shadow flex items-center gap-0.5">
                                <Calendar className="w-2.5 h-2.5" aria-hidden="true" />
                                <span>Upcoming</span>
                              </div>
                            )}
                          </div>

                          {/* Meta Info */}
                          <div className="p-3 flex-1 flex flex-col justify-between space-y-1">
                            <h5
                              className={`text-xs font-bold line-clamp-2 leading-snug ${
                                isCurrent
                                  ? "text-primary-text"
                                  : "text-foreground group-hover/part:text-primary-text transition"
                              }`}
                            >
                              {part.title}
                            </h5>
                            <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1 tabular-nums">
                              {part.isUpcoming ? (
                                <span className="text-primary-text font-semibold text-[10px]">
                                  {part.releaseDate
                                    ? `Start: ${formatGermanReleaseDate(part.releaseDate)}`
                                    : "Upcoming (Datum offen)"}
                                </span>
                              ) : (
                                <span>{part.releaseYear || "–"}</span>
                              )}
                              {part.voteAverage > 0 && (
                                <span className="flex items-center gap-1 text-primary-text font-semibold">
                                  <Star className="w-3 h-3 fill-current" />
                                  {part.voteAverage.toFixed(1)}
                                </span>
                              )}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Link to Curated Collection if part of MCU, Star Wars, Harry Potter, etc. */}
              {curatedCollection && (
                <div className="border-t border-border pt-5">
                  <Link
                    href={`/collections/${curatedCollection.id}`}
                    onClick={() => onClose()}
                    className="p-4 rounded-2xl bg-muted/50 border border-primary/35 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-primary transition group"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-primary-soft text-primary-text border border-primary/30 flex items-center justify-center text-xl flex-shrink-0">
                        🎬
                      </div>
                      <div className="min-w-0">
                        <div className="text-[11px] font-bold text-primary-text uppercase tracking-wider">
                          CineCircle Universum & Sammlung
                        </div>
                        <div className="text-sm font-black text-foreground group-hover:text-primary-text transition truncate tabular-nums">
                          {curatedCollection.name} ({curatedCollection.movies.length} Titel)
                        </div>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-primary-text flex items-center gap-1 group-hover:translate-x-1 transition whitespace-nowrap self-end sm:self-auto">
                      Ganze Reihe ansehen <ChevronRight className="w-4 h-4" />
                    </span>
                  </Link>
                </div>
              )}
              {/* Mobile Bottom Dismiss Button for 1-hand thumb ergonomics */}
              <div className="pt-6 pb-2 sm:hidden flex justify-center">
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full min-h-[44px] py-3 rounded-2xl bg-muted border border-border text-foreground font-bold text-xs active:bg-secondary transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <X className="w-4 h-4 text-muted-foreground" />
                  <span>Schließen</span>
                </button>
              </div>
            </div>
          </div>
        </div>
    </BottomSheetDialog>
  );
}
