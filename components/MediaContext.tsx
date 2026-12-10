"use client";

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";
import { MediaItem } from "@/lib/tmdb";
import { MediaModal } from "./MediaModal";
import { SearchModal } from "./SearchModal";
import { SubscriptionModal } from "./SubscriptionModal";
import { QuickRatingModal, RatingTarget } from "./QuickRatingModal";
import { AvatarPickerModal } from "./AvatarPickerModal";
import {
  ConfirmDialogModal,
  ConfirmDialogOptions,
  ToastItem,
  ToastOptions,
  ToastStack,
} from "./FeedbackOverlay";
import type {
  AppMediaStatus,
  AppRecommendation,
  AppCustomCollection,
  AppCustomCollectionMovie,
  AppUserBadge,
} from "@/lib/store";
import type { CollectionMovie } from "@/lib/collections";
import { useSession, signOut } from "next-auth/react";
import { parseMediaDeepLink } from "@/lib/share";
import {
  clearOfflineWatchlist,
  readOfflineWatchlist,
  saveOfflineWatchlist,
} from "@/lib/offline-watchlist";

export interface FriendRequestItem {
  requestId: string;
  user: {
    id: string;
    name: string;
    email: string;
    image?: string | null;
  };
  createdAt: string;
}

export interface FriendGroup {
  id: string;
  name: string;
  emoji: string;
  memberNames: string[];
}

const LEGACY_DEFAULT_GROUP_IDS = ["grp_wg_couch", "grp_kino_nerds", "grp_date_night"];

interface MediaContextType {
  openMediaModal: (item: {
    id: number;
    mediaType: "movie" | "tv";
    title?: string;
    posterPath?: string | null;
    genreIds?: number[];
  }) => void;
  closeMediaModal: () => void;
  openSearch: (mode?: "quick" | "extended" | any) => void;
  closeSearch: () => void;
  openSubscriptions: () => void;
  userSubscriptions: string[];
  setUserSubscriptions: (subs: string[]) => void;
  onlyMySubs: boolean;
  setOnlyMySubs: (val: boolean) => void;
  toggleOnlyMySubs: () => void;
  openRatingModal: (target: RatingTarget) => void;
  friendGroups: FriendGroup[];
  addFriendGroup: (name: string, emoji: string, memberNames: string[]) => void;
  updateFriendGroup: (id: string, name: string, emoji: string, memberNames: string[]) => void;
  deleteFriendGroup: (id: string) => void;
  communityData: {
    mediaStatuses: AppMediaStatus[];
    recommendations: AppRecommendation[];
    friends: any[];
    friendRequests: {
      pendingReceived: FriendRequestItem[];
      pendingSent: FriendRequestItem[];
    };
    customCollections?: AppCustomCollection[];
    officialCollectionAdditions?: Record<string, CollectionMovie[]>;
    userBadges?: Record<string, AppUserBadge[]>;
  };
  customCollections: AppCustomCollection[];
  officialCollectionAdditions: Record<string, CollectionMovie[]>;
  saveCustomCollection: (params: {
    id?: string;
    name: string;
    tagline?: string;
    description: string;
    emoji?: string;
    posterPath?: string | null;
    backdropPath?: string | null;
    movies: AppCustomCollectionMovie[];
    visibility: "PRIVATE" | "FRIENDS" | "PUBLIC";
    targetType?: "ALL" | "CUSTOM" | string;
    targetNames?: string[];
    targetGroupIds?: string[];
    targetUserIds?: string[];
  }) => Promise<boolean>;
  deleteCustomCollection: (collectionId: string) => Promise<boolean>;
  approveCustomCollection: (
    collectionId: string,
    approvalStatus: "APPROVED" | "REJECTED"
  ) => Promise<boolean>;
  promoteCustomCollection: (
    collectionId: string,
    officialCategory: "franchise" | "director" | null
  ) => Promise<{ ok: boolean; message?: string; error?: string }>;
  addMovieToOfficialCollection: (
    collectionId: string,
    movie: CollectionMovie
  ) => Promise<{ ok: boolean; message?: string; error?: string }>;
  removeMovieFromOfficialCollection: (
    collectionId: string,
    tmdbId: number,
    mediaType?: "movie" | "tv"
  ) => Promise<boolean>;
  upvoteCustomCollection: (collectionId: string) => Promise<void>;
  addCustomCollectionComment: (collectionId: string, text: string) => Promise<void>;
  deleteCustomCollectionComment: (collectionId: string, commentId: string) => Promise<void>;
  refreshCommunity: () => Promise<void>;
  updateMediaStatus: (params: {
    tmdbId: number;
    mediaType: "movie" | "tv";
    title: string;
    posterPath?: string | null;
    releaseYear?: string | null;
    status: "WATCHED" | "WATCHLIST" | "WATCHING" | "NONE";
    rating?: number | null;
    watchedSeasons?: number[] | null;
    totalSeasons?: number | null;
  }) => Promise<boolean>;
  submitRecommendation: (params: {
    tmdbId: number;
    mediaType: "movie" | "tv";
    title: string;
    posterPath?: string | null;
    backdropPath?: string | null;
    releaseYear?: string | null;
    rating: number;
    comment: string;
    tags: string[];
    targetType?: "ALL" | "GROUPS" | "FRIENDS" | "CUSTOM" | string;
    targetNames?: string[];
    targetGroupIds?: string[];
    targetUserIds?: string[];
  }) => Promise<void>;
  updateRecommendation: (params: {
    recommendationId: string;
    rating: number;
    comment: string;
    tags: string[];
    targetType?: "ALL" | "GROUPS" | "FRIENDS" | "CUSTOM" | string;
    targetNames?: string[];
    targetGroupIds?: string[];
    targetUserIds?: string[];
  }) => Promise<void>;
  deleteRecommendation: (recommendationId: string) => Promise<void>;
  upvoteRecommendation: (recommendationId: string) => Promise<void>;
  addRecommendationReply: (recommendationId: string, text: string) => Promise<void>;
  deleteRecommendationReply: (replyId: string) => Promise<void>;
  sendFriendRequest: (target: string) => Promise<{ success: boolean; message?: string; error?: string }>;
  acceptFriendRequest: (requestId: string) => Promise<{ success: boolean; error?: string }>;
  declineFriendRequest: (requestId: string) => Promise<{ success: boolean; error?: string }>;
  removeFriend: (friendUserId: string) => Promise<{ success: boolean; error?: string }>;
  searchUsers: (query: string) => Promise<any[]>;
  openAvatarPicker: () => void;
  closeAvatarPicker: () => void;
  currentUserAvatar: string | null;
  updateUserAvatar: (avatarUrl: string | null) => Promise<void>;
  showToast: (message: string, options?: ToastOptions) => void;
  confirmDialog: (options: ConfirmDialogOptions) => Promise<boolean>;
  isOfflineSnapshot: boolean;
}

const MediaContext = createContext<MediaContextType | null>(null);

export function MediaProvider({ children }: { children: React.ReactNode }) {
  const { data: session, status: sessionStatus } = useSession();
  const [selectedMedia, setSelectedMedia] = useState<{
    id: number;
    mediaType: "movie" | "tv";
    title?: string;
    posterPath?: string | null;
    genreIds?: number[];
  } | null>(null);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchInitialMode, setSearchInitialMode] = useState<"quick" | "extended">("quick");
  const [isSubsOpen, setIsSubsOpen] = useState(false);
  const [isAvatarPickerOpen, setIsAvatarPickerOpen] = useState(false);
  const [currentUserAvatar, setCurrentUserAvatar] = useState<string | null>(null);
  const [ratingTarget, setRatingTarget] = useState<RatingTarget | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastTimersRef = useRef<
    Map<string, { timeoutId?: ReturnType<typeof setTimeout>; remainingMs: number; startedAt: number }>
  >(new Map());
  const toastPausedRef = useRef(false);
  const [activeConfirm, setActiveConfirm] = useState<{
    request: ConfirmDialogOptions & { id: string };
    resolve: (confirmed: boolean) => void;
  } | null>(null);
  const confirmQueueRef = useRef<
    Array<{ request: ConfirmDialogOptions & { id: string }; resolve: (confirmed: boolean) => void }>
  >([]);
  const [userSubscriptions, setUserSubscriptionsState] = useState<string[]>(["netflix", "prime", "disney"]);
  const [onlyMySubs, setOnlyMySubsState] = useState<boolean>(true);
  const [friendGroups, setFriendGroupsState] = useState<FriendGroup[]>([]);
  const [isOfflineSnapshot, setIsOfflineSnapshot] = useState<boolean>(false);
  const [hasSyncedCommunity, setHasSyncedCommunity] = useState<boolean>(false);
  const [communityData, setCommunityData] = useState<{
    mediaStatuses: AppMediaStatus[];
    recommendations: AppRecommendation[];
    friends: any[];
    friendRequests: {
      pendingReceived: FriendRequestItem[];
      pendingSent: FriendRequestItem[];
    };
    customCollections?: AppCustomCollection[];
    officialCollectionAdditions?: Record<string, CollectionMovie[]>;
    userBadges?: Record<string, AppUserBadge[]>;
  }>({
    mediaStatuses: [],
    recommendations: [],
    friends: [],
    friendRequests: {
      pendingReceived: [],
      pendingSent: [],
    },
    customCollections: [],
    officialCollectionAdditions: {},
    userBadges: {},
  });

  // Load subscriptions, onlyMySubs & friendGroups from localStorage on start
  useEffect(() => {
    try {
      const saved = localStorage.getItem("cinecircle_subs");
      if (saved) {
        setUserSubscriptionsState(JSON.parse(saved));
      }
      const savedFilter = localStorage.getItem("cinecircle_only_my_subs");
      if (savedFilter !== null) {
        setOnlyMySubsState(savedFilter === "true");
      }
      const savedGroups = localStorage.getItem("cinecircle_friend_groups");
      if (savedGroups) {
        const parsed = JSON.parse(savedGroups);
        if (Array.isArray(parsed)) {
          const cleaned: FriendGroup[] = parsed.slice(0, 30).flatMap((entry): FriendGroup[] => {
            if (!entry || typeof entry !== "object") return [];
            const raw = entry as Record<string, unknown>;
            const id = typeof raw.id === "string" ? raw.id.trim() : "";
            if (!/^grp_[a-zA-Z0-9_-]{1,64}$/.test(id) || LEGACY_DEFAULT_GROUP_IDS.includes(id)) {
              return [];
            }
            const name = typeof raw.name === "string" ? raw.name.trim().slice(0, 80) : "";
            if (!name) return [];
            const emoji =
              (typeof raw.emoji === "string" ? raw.emoji.trim().slice(0, 16) : "") || "🍿";
            const memberNames = Array.isArray(raw.memberNames)
              ? raw.memberNames
                  .filter((m): m is string => typeof m === "string")
                  .map((m) => m.trim().slice(0, 80))
                  .filter(Boolean)
                  .slice(0, 50)
              : [];
            const ownerId =
              typeof raw.ownerId === "string" ? raw.ownerId.trim().slice(0, 64) : undefined;
            const ownerName =
              typeof raw.ownerName === "string" ? raw.ownerName.trim().slice(0, 80) : undefined;
            const cleanGroup: FriendGroup & { ownerId?: string; ownerName?: string } = {
              id,
              name,
              emoji,
              memberNames,
              ...(ownerId ? { ownerId } : {}),
              ...(ownerName ? { ownerName } : {}),
            };
            return [cleanGroup];
          });
          setFriendGroupsState(cleaned);
          localStorage.setItem("cinecircle_friend_groups", JSON.stringify(cleaned));
        }
      }
    } catch {
      // ignore
    }
  }, []);

  // Open shared movie/series deep-link (`/?media=movie-27205`) once on initial page load
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const parsed = parseMediaDeepLink(params.get("media"));
    if (parsed) {
      setSelectedMedia({ id: parsed.id, mediaType: parsed.mediaType });
      params.delete("media");
      const nextUrl = `${window.location.pathname}${params.toString() ? `?${params.toString()}` : ""}${window.location.hash}`;
      try {
        window.history.replaceState(window.history.state, "", nextUrl);
      } catch {
        // Ignore restricted history API contexts
      }
    }
  }, []);

  // Immediately sign out and clear cached data if the user's account was banned by an admin
  useEffect(() => {
    if (sessionStatus === "authenticated" && (session?.user as { isBanned?: boolean } | undefined)?.isBanned) {
      clearOfflineWatchlist();
      signOut({ callbackUrl: "/login?error=AccountBanned" });
    }
  }, [sessionStatus, session]);

  // Persist a read-only offline snapshot of the signed-in user's own list (cleared on confirmed logout)
  useEffect(() => {
    if (sessionStatus === "unauthenticated") {
      if (typeof navigator === "undefined" || navigator.onLine !== false) {
        clearOfflineWatchlist();
      }
      return;
    }
    if (sessionStatus !== "authenticated" || !session?.user) {
      return;
    }
    const rawUserId = (session.user as { id?: unknown }).id;
    const myUserId = typeof rawUserId === "string" ? rawUserId.trim() : "";
    if (!myUserId) return;

    // Immediately evict any snapshot belonging to a different account before sync completes
    const existing = readOfflineWatchlist();
    if (existing && existing.ownerId !== myUserId) {
      clearOfflineWatchlist();
    }

    if (isOfflineSnapshot || !hasSyncedCommunity) {
      return;
    }

    const myItems = communityData.mediaStatuses.filter((m) => m.userId === myUserId);
    if (myItems.length > 0) {
      saveOfflineWatchlist(myUserId, myItems);
    } else {
      clearOfflineWatchlist();
    }
  }, [session, sessionStatus, communityData.mediaStatuses, isOfflineSnapshot, hasSyncedCommunity]);

  // Normalize user aliases in friendGroups whenever session user name is loaded
  useEffect(() => {
    const currentName = session?.user?.name;
    if (!currentName) return;

    setFriendGroupsState((prev) => {
      let changed = false;
      const updated = prev.map((g) => {
        const normalized = g.memberNames.map((m) => {
          const a = m.toLowerCase().trim();
          const b = currentName.toLowerCase().trim();
          const aParts = a.split(/\s+/);
          const bParts = b.split(/\s+/);
          const isSame =
            a === b ||
            (aParts[0] === bParts[0] && (aParts.length === 1 || bParts.length === 1)) ||
            a.startsWith(b) ||
            b.startsWith(a);

          if (isSame && m !== currentName) {
            changed = true;
            return currentName;
          }
          return m;
        });

        // Deduplicate
        const deduped: string[] = [];
        for (const n of normalized) {
          if (!deduped.some((d) => d.toLowerCase() === n.toLowerCase())) {
            deduped.push(n);
          } else {
            changed = true;
          }
        }

        if (changed) {
          return { ...g, memberNames: deduped };
        }
        return g;
      });

      if (changed) {
        try {
          localStorage.setItem("cinecircle_friend_groups", JSON.stringify(updated));
        } catch {
          // ignore
        }
        syncGroupsToDb(updated);
        return updated;
      }
      return prev;
    });
  }, [session?.user?.name]);

  const syncGroupsToDb = (groups: FriendGroup[]) => {
    if (session?.user) {
      fetch("/api/community", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "friend_groups", friendGroups: groups }),
      }).catch(console.error);
    }
  };

  const sanitizeMemberNames = (names: string[]): string[] => {
    const currentName = session?.user?.name;
    const clean: string[] = [];
    for (const raw of names) {
      const trimmed = (raw || "").trim().replace(/^@/, "");
      if (!trimmed) continue;
      let finalName = trimmed;
      if (currentName) {
        const a = trimmed.toLowerCase();
        const b = currentName.toLowerCase();
        const aParts = a.split(/\s+/);
        const bParts = b.split(/\s+/);
        if (
          a === b ||
          (aParts[0] === bParts[0] && (aParts.length === 1 || bParts.length === 1)) ||
          a.startsWith(b) ||
          b.startsWith(a)
        ) {
          finalName = currentName;
        }
      }
      if (!clean.some((existing) => existing.toLowerCase() === finalName.toLowerCase())) {
        clean.push(finalName);
      }
    }
    return clean;
  };

  const addFriendGroup = (name: string, emoji: string, memberNames: string[]) => {
    const cleanMembers = sanitizeMemberNames(memberNames);
    if (!name.trim() || cleanMembers.length === 0) return;
    const newGroup: FriendGroup = {
      id: `grp_${Date.now()}`,
      name: name.trim(),
      emoji: emoji || "🍿",
      memberNames: cleanMembers,
    };
    const updated = [...friendGroups, newGroup];
    setFriendGroupsState(updated);
    try {
      localStorage.setItem("cinecircle_friend_groups", JSON.stringify(updated));
    } catch {
      // ignore
    }
    if (session?.user) {
      fetch("/api/community", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "save_friend_group", group: newGroup }),
      }).catch(console.error);
    }
  };

  const updateFriendGroup = (id: string, name: string, emoji: string, memberNames: string[]) => {
    const cleanMembers = sanitizeMemberNames(memberNames);
    if (!name.trim() || cleanMembers.length === 0) return;
    const updatedGroup = { id, name: name.trim(), emoji: emoji || "🍿", memberNames: cleanMembers };
    const updated = friendGroups.map((g) =>
      g.id === id ? { ...g, ...updatedGroup } : g
    );
    setFriendGroupsState(updated);
    try {
      localStorage.setItem("cinecircle_friend_groups", JSON.stringify(updated));
    } catch {
      // ignore
    }
    if (session?.user) {
      fetch("/api/community", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "save_friend_group", group: updatedGroup }),
      }).catch(console.error);
    }
  };

  const deleteFriendGroup = (id: string) => {
    const updated = friendGroups.filter((g) => g.id !== id);
    setFriendGroupsState(updated);
    try {
      localStorage.setItem("cinecircle_friend_groups", JSON.stringify(updated));
    } catch {
      // ignore
    }
    if (session?.user) {
      fetch("/api/community", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete_friend_group", groupId: id }),
      }).catch(console.error);
    }
  };

  const setOnlyMySubs = (val: boolean) => {
    setOnlyMySubsState(val);
    try {
      localStorage.setItem("cinecircle_only_my_subs", String(val));
    } catch {
      // ignore
    }
  };

  const toggleOnlyMySubs = () => {
    setOnlyMySubs(!onlyMySubs);
  };

  const refreshCommunity = async () => {
    try {
      const res = await fetch("/api/community");
      if (res.ok) {
        const data = await res.json();
        setCommunityData(data);
        setIsOfflineSnapshot(false);
        setHasSyncedCommunity(true);

        // Synchronize friendGroups from Database <-> localStorage
        if (Array.isArray(data.friendGroups)) {
          if (data.friendGroups.length > 0) {
            setFriendGroupsState(data.friendGroups);
            try {
              localStorage.setItem("cinecircle_friend_groups", JSON.stringify(data.friendGroups));
            } catch {
              // ignore
            }
          } else {
            // DB has no groups yet, but local device may have groups (e.g. created on laptop)
            const local = localStorage.getItem("cinecircle_friend_groups");
            if (local) {
              try {
                const parsed = JSON.parse(local);
                if (Array.isArray(parsed) && parsed.length > 0) {
                  // Push local groups to DB so PC and all devices receive them!
                  syncGroupsToDb(parsed);
                }
              } catch {
                // ignore
              }
            }
          }
        }
      }
    } catch (err) {
      console.error("Failed to fetch community data:", err);
      const rawUserId = (session?.user as { id?: unknown } | undefined)?.id;
      const myUserId = typeof rawUserId === "string" ? rawUserId.trim() : "";
      const snapshot = myUserId ? readOfflineWatchlist(myUserId) : null;
      if (snapshot && snapshot.items.length > 0 && session?.user) {
        const myName = session.user.name || "Ich";
        setIsOfflineSnapshot(true);
        setCommunityData((prev) =>
          prev.mediaStatuses.length > 0
            ? prev
            : {
                ...prev,
                mediaStatuses: snapshot.items.map((item) => ({
                  ...item,
                  userId: myUserId,
                  userName: myName,
                  updatedAt: item.updatedAt || snapshot.savedAt,
                })),
              }
        );
      }
    }
  };

  useEffect(() => {
    setHasSyncedCommunity(false);
    refreshCommunity();
  }, [session]);

  const setUserSubscriptions = (subs: string[]) => {
    setUserSubscriptionsState(subs);
    try {
      localStorage.setItem("cinecircle_subs", JSON.stringify(subs));
    } catch {
      // ignore
    }
    if (session?.user) {
      fetch("/api/community", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "subscriptions", subscriptions: subs }),
      }).catch(console.error);
    }
  };

  const updateMediaStatus = async (params: {
    tmdbId: number;
    mediaType: "movie" | "tv";
    title: string;
    posterPath?: string | null;
    releaseYear?: string | null;
    status: "WATCHED" | "WATCHLIST" | "WATCHING" | "NONE";
    rating?: number | null;
    watchedSeasons?: number[] | null;
    totalSeasons?: number | null;
  }) => {
    const safeStatus =
      params.status === "WATCHING" && params.mediaType !== "tv" ? "WATCHED" : params.status;
    const myUserId = (session?.user as any)?.id || "user_lukas";
    const myName = session?.user?.name || "Lukas Reinle";
    const myImage = session?.user?.image || null;

    // Snapshot for rollback in case of error
    const previousStatuses = communityData.mediaStatuses;

    // 1. Optimistic Instant UI Update (0 ms latency)
    setCommunityData((prev) => {
      const matchIndex = prev.mediaStatuses.findIndex(
        (m) =>
          m.tmdbId === params.tmdbId &&
          m.mediaType === params.mediaType &&
          (m.userId === myUserId || (myName && m.userName?.toLowerCase() === myName.toLowerCase()))
      );

      let nextStatuses = [...prev.mediaStatuses];

      if (safeStatus === "NONE") {
        if (matchIndex >= 0) {
          nextStatuses.splice(matchIndex, 1);
        }
      } else if (matchIndex >= 0) {
        nextStatuses[matchIndex] = {
          ...nextStatuses[matchIndex],
          status: safeStatus,
          rating: params.rating !== undefined ? params.rating : nextStatuses[matchIndex].rating,
          watchedSeasons:
            params.watchedSeasons !== undefined
              ? params.watchedSeasons
              : nextStatuses[matchIndex].watchedSeasons,
          totalSeasons:
            params.totalSeasons !== undefined
              ? params.totalSeasons
              : nextStatuses[matchIndex].totalSeasons,
          updatedAt: new Date().toISOString(),
        };
      } else {
        nextStatuses.push({
          id: `opt_${Date.now()}`,
          userId: myUserId,
          userName: myName,
          userImage: myImage,
          tmdbId: params.tmdbId,
          mediaType: params.mediaType,
          title: params.title,
          posterPath: params.posterPath || null,
          releaseYear: params.releaseYear || null,
          status: safeStatus,
          rating: params.rating ?? null,
          watchedSeasons: params.watchedSeasons ?? null,
          totalSeasons: params.totalSeasons ?? null,
          updatedAt: new Date().toISOString(),
        });
      }

      return {
        ...prev,
        mediaStatuses: nextStatuses,
      };
    });

    // 2. Perform server request in background
    try {
      const res = await fetch("/api/community", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "status", ...params, status: safeStatus }),
      });
      if (res.ok) {
        const data = await res.json();
        setCommunityData(data);
        return true;
      } else {
        // Rollback
        setCommunityData((prev) => ({ ...prev, mediaStatuses: previousStatuses }));
        return false;
      }
    } catch (err) {
      console.error("Error updating media status:", err);
      // Rollback
      setCommunityData((prev) => ({ ...prev, mediaStatuses: previousStatuses }));
      return false;
    }
  };

  const submitRecommendation = async (params: {
    tmdbId: number;
    mediaType: "movie" | "tv";
    title: string;
    posterPath?: string | null;
    backdropPath?: string | null;
    releaseYear?: string | null;
    rating: number;
    comment: string;
    tags: string[];
    targetType?: "ALL" | "GROUPS" | "FRIENDS" | "CUSTOM" | string;
    targetNames?: string[];
    targetGroupIds?: string[];
    targetUserIds?: string[];
  }) => {
    try {
      const res = await fetch("/api/community", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "recommend", ...params }),
      });
      if (res.ok) {
        const data = await res.json();
        setCommunityData(data);
      }
    } catch (err) {
      console.error("Error submitting recommendation:", err);
    }
  };

  const updateRecommendation = async (params: {
    recommendationId: string;
    rating: number;
    comment: string;
    tags: string[];
    targetType?: "ALL" | "GROUPS" | "FRIENDS" | "CUSTOM" | string;
    targetNames?: string[];
    targetGroupIds?: string[];
    targetUserIds?: string[];
  }) => {
    try {
      const res = await fetch("/api/community", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "update_recommendation", ...params }),
      });
      if (res.ok) {
        const data = await res.json();
        setCommunityData(data);
      }
    } catch (err) {
      console.error("Error updating recommendation:", err);
    }
  };

  const deleteRecommendation = async (recommendationId: string) => {
    try {
      const res = await fetch("/api/community", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete_recommendation", recommendationId }),
      });
      if (res.ok) {
        const data = await res.json();
        setCommunityData(data);
      }
    } catch (err) {
      console.error("Error deleting recommendation:", err);
    }
  };

  const upvoteRecommendation = async (recommendationId: string) => {
    try {
      const res = await fetch("/api/community", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "upvote", recommendationId }),
      });
      if (res.ok) {
        const data = await res.json();
        setCommunityData(data);
      }
    } catch (err) {
      console.error("Error upvoting:", err);
    }
  };

  const addRecommendationReply = async (recommendationId: string, text: string) => {
    if (!text.trim()) return;
    try {
      const res = await fetch("/api/community", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "add_reply", recommendationId, text: text.trim() }),
      });
      if (res.ok) {
        const data = await res.json();
        setCommunityData(data);
      }
    } catch (err) {
      console.error("Error adding recommendation reply:", err);
    }
  };

  const deleteRecommendationReply = async (replyId: string) => {
    try {
      const res = await fetch("/api/community", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete_reply", replyId }),
      });
      if (res.ok) {
        const data = await res.json();
        setCommunityData(data);
      }
    } catch (err) {
      console.error("Error deleting recommendation reply:", err);
    }
  };

  const saveCustomCollection = async (params: {
    id?: string;
    name: string;
    tagline?: string;
    description: string;
    emoji?: string;
    posterPath?: string | null;
    backdropPath?: string | null;
    movies: AppCustomCollectionMovie[];
    visibility: "PRIVATE" | "FRIENDS" | "PUBLIC";
    targetType?: "ALL" | "CUSTOM" | string;
    targetNames?: string[];
    targetGroupIds?: string[];
    targetUserIds?: string[];
  }): Promise<boolean> => {
    try {
      const res = await fetch("/api/community", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "save_custom_collection", ...params }),
      });
      if (res.ok) {
        const data = await res.json();
        setCommunityData(data);
        return true;
      }
      return false;
    } catch (err) {
      console.error("Error saving custom collection:", err);
      return false;
    }
  };

  const deleteCustomCollection = async (collectionId: string): Promise<boolean> => {
    try {
      const res = await fetch("/api/community", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete_custom_collection", collectionId }),
      });
      if (res.ok) {
        const data = await res.json();
        setCommunityData(data);
        return true;
      }
      return false;
    } catch (err) {
      console.error("Error deleting custom collection:", err);
      return false;
    }
  };

  const approveCustomCollection = async (
    collectionId: string,
    approvalStatus: "APPROVED" | "REJECTED"
  ): Promise<boolean> => {
    try {
      const res = await fetch("/api/community", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "approve_custom_collection",
          collectionId,
          approvalStatus,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setCommunityData(data);
        return true;
      }
      return false;
    } catch (err) {
      console.error("Error approving custom collection:", err);
      return false;
    }
  };

  const promoteCustomCollection = async (
    collectionId: string,
    officialCategory: "franchise" | "director" | null
  ): Promise<{ ok: boolean; message?: string; error?: string }> => {
    try {
      const res = await fetch("/api/community", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "promote_custom_collection",
          collectionId,
          officialCategory,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setCommunityData(data);
        return { ok: true, message: data.actionMessage };
      }
      return { ok: false, error: data.error || "Konnte nicht aktualisiert werden." };
    } catch (err) {
      console.error("Error promoting custom collection:", err);
      return { ok: false, error: "Netzwerkfehler." };
    }
  };

  const addMovieToOfficialCollection = async (
    collectionId: string,
    movie: CollectionMovie
  ): Promise<{ ok: boolean; message?: string; error?: string }> => {
    try {
      const res = await fetch("/api/community", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "add_official_collection_movie",
          collectionId,
          movie,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setCommunityData(data);
        return { ok: true, message: data.actionMessage };
      }
      return { ok: false, error: data.error || "Titel konnte nicht hinzugefügt werden." };
    } catch (err) {
      console.error("Error adding movie to official collection:", err);
      return { ok: false, error: "Netzwerkfehler." };
    }
  };

  const removeMovieFromOfficialCollection = async (
    collectionId: string,
    tmdbId: number,
    mediaType: "movie" | "tv" = "movie"
  ): Promise<boolean> => {
    try {
      const res = await fetch("/api/community", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "remove_official_collection_movie",
          collectionId,
          tmdbId,
          mediaType,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setCommunityData(data);
        return true;
      }
      return false;
    } catch (err) {
      console.error("Error removing movie from official collection:", err);
      return false;
    }
  };

  const upvoteCustomCollection = async (collectionId: string) => {
    try {
      const res = await fetch("/api/community", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "upvote_custom_collection", collectionId }),
      });
      if (res.ok) {
        const data = await res.json();
        setCommunityData(data);
      }
    } catch (err) {
      console.error("Error upvoting custom collection:", err);
    }
  };

  const addCustomCollectionComment = async (collectionId: string, text: string) => {
    if (!text.trim()) return;
    try {
      const res = await fetch("/api/community", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "add_custom_collection_comment",
          collectionId,
          text: text.trim(),
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setCommunityData(data);
      }
    } catch (err) {
      console.error("Error adding custom collection comment:", err);
    }
  };

  const deleteCustomCollectionComment = async (collectionId: string, commentId: string) => {
    try {
      const res = await fetch("/api/community", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "delete_custom_collection_comment",
          collectionId,
          commentId,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setCommunityData(data);
      }
    } catch (err) {
      console.error("Error deleting custom collection comment:", err);
    }
  };

  const sendFriendRequest = async (target: string) => {
    try {
      const res = await fetch("/api/community", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "friend_request", target }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data.error || "Fehler beim Senden der Anfrage." };
      }
      setCommunityData(data);
      return { success: true, message: data.actionMessage || "Anfrage gesendet!" };
    } catch {
      return { success: false, error: "Netzwerkfehler." };
    }
  };

  const acceptFriendRequest = async (requestId: string) => {
    try {
      const res = await fetch("/api/community", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "accept_friend", requestId }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data.error || "Fehler beim Annehmen." };
      }
      setCommunityData(data);
      return { success: true };
    } catch {
      return { success: false, error: "Netzwerkfehler." };
    }
  };

  const declineFriendRequest = async (requestId: string) => {
    try {
      const res = await fetch("/api/community", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "decline_friend", requestId }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data.error || "Fehler beim Ablehnen." };
      }
      setCommunityData(data);
      return { success: true };
    } catch {
      return { success: false, error: "Netzwerkfehler." };
    }
  };

  const removeFriend = async (friendUserId: string) => {
    try {
      const res = await fetch("/api/community", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "remove_friend", friendUserId }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data.error || "Fehler beim Entfernen." };
      }
      setCommunityData(data);
      return { success: true };
    } catch {
      return { success: false, error: "Netzwerkfehler." };
    }
  };

  const searchUsers = async (query: string): Promise<any[]> => {
    try {
      const res = await fetch("/api/community", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "search_users", query }),
      });
      if (res.ok) {
        const data = await res.json();
        return data.users || [];
      }
      return [];
    } catch {
      return [];
    }
  };

  useEffect(() => {
    if (session?.user?.image) {
      setCurrentUserAvatar(session.user.image);
    } else if (session?.user?.email) {
      const me = communityData.friends.find(
        (f) => f.email?.toLowerCase() === session.user?.email?.toLowerCase()
      );
      if (me?.image) {
        setCurrentUserAvatar(me.image);
      }
    }
  }, [session?.user?.image, session?.user?.email, communityData.friends]);

  const updateUserAvatar = async (avatarUrl: string | null) => {
    setCurrentUserAvatar(avatarUrl);
    try {
      const res = await fetch("/api/community", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "avatar", image: avatarUrl }),
      });
      if (res.ok) {
        const data = await res.json();
        setCommunityData(data);
      }
    } catch (err) {
      console.error("Error updating avatar:", err);
    }
  };

  const handleSaveRating = async (
    rating?: number,
    watchedSeasons?: number[] | null,
    totalSeasons?: number | null,
    status: "WATCHED" | "WATCHING" = "WATCHED"
  ) => {
    if (!ratingTarget) return;
    const effectiveStatus =
      status === "WATCHING" && ratingTarget.mediaType === "tv" ? "WATCHING" : "WATCHED";
    await updateMediaStatus({
      tmdbId: ratingTarget.tmdbId,
      mediaType: ratingTarget.mediaType,
      title: ratingTarget.title,
      posterPath: ratingTarget.posterPath,
      releaseYear: ratingTarget.releaseYear,
      status: effectiveStatus,
      rating,
      watchedSeasons,
      totalSeasons,
    });
    setRatingTarget(null);
  };

  const handleRemoveWatched = async () => {
    if (!ratingTarget) return;
    await updateMediaStatus({
      tmdbId: ratingTarget.tmdbId,
      mediaType: ratingTarget.mediaType,
      title: ratingTarget.title,
      status: "NONE",
    });
    setRatingTarget(null);
  };

  const dismissToast = useCallback((id: string) => {
    const timer = toastTimersRef.current.get(id);
    if (timer?.timeoutId) clearTimeout(timer.timeoutId);
    toastTimersRef.current.delete(id);
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const scheduleToastRemoval = useCallback(
    (id: string, delayMs: number) => {
      const existing = toastTimersRef.current.get(id);
      if (existing?.timeoutId) clearTimeout(existing.timeoutId);

      if (toastPausedRef.current) {
        toastTimersRef.current.set(id, { remainingMs: delayMs, startedAt: Date.now() });
        return;
      }

      const timeoutId = setTimeout(() => {
        dismissToast(id);
      }, delayMs);
      toastTimersRef.current.set(id, { timeoutId, remainingMs: delayMs, startedAt: Date.now() });
    },
    [dismissToast]
  );

  const showToast = useCallback(
    (message: string, options?: ToastOptions) => {
      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const item: ToastItem = {
        id,
        message,
        type: options?.type ?? "info",
        actionLabel: options?.actionLabel,
        actionHref: options?.actionHref,
        onAction: options?.onAction,
      };
      const durationMs =
        options?.durationMs ?? (options?.actionHref || options?.onAction ? 6000 : 4000);

      setToasts((prev) => [...prev.slice(-2), item]);
      scheduleToastRemoval(id, durationMs);
    },
    [scheduleToastRemoval]
  );

  const handleToastPauseChange = useCallback(
    (paused: boolean) => {
      toastPausedRef.current = paused;
      if (paused) {
        const now = Date.now();
        toastTimersRef.current.forEach((entry, id) => {
          if (entry.timeoutId) {
            clearTimeout(entry.timeoutId);
            const elapsed = now - entry.startedAt;
            toastTimersRef.current.set(id, {
              remainingMs: Math.max(800, entry.remainingMs - elapsed),
              startedAt: now,
            });
          }
        });
      } else {
        toastTimersRef.current.forEach((entry, id) => {
          if (!entry.timeoutId) {
            scheduleToastRemoval(id, entry.remainingMs);
          }
        });
      }
    },
    [scheduleToastRemoval]
  );

  const confirmDialog = useCallback((options: ConfirmDialogOptions) => {
    return new Promise<boolean>((resolve) => {
      const entry = {
        request: {
          ...options,
          id: `confirm_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        },
        resolve,
      };
      setActiveConfirm((current) => {
        if (!current) return entry;
        confirmQueueRef.current.push(entry);
        return current;
      });
    });
  }, []);

  const handleResolveConfirm = useCallback((confirmed: boolean) => {
    setActiveConfirm((current) => {
      if (current) {
        current.resolve(confirmed);
      }
      const next = confirmQueueRef.current.shift() || null;
      return next;
    });
  }, []);

  useEffect(() => {
    const timers = toastTimersRef.current;
    return () => {
      timers.forEach((entry) => {
        if (entry.timeoutId) clearTimeout(entry.timeoutId);
      });
      timers.clear();
    };
  }, []);

  return (
    <MediaContext.Provider
      value={{
        openMediaModal: (item) => setSelectedMedia(item),
        closeMediaModal: () => setSelectedMedia(null),
        openSearch: (mode?: "quick" | "extended" | any) => {
          if (mode === "quick" || mode === "extended") setSearchInitialMode(mode);
          setIsSearchOpen(true);
        },
        closeSearch: () => setIsSearchOpen(false),
        openSubscriptions: () => setIsSubsOpen(true),
        userSubscriptions,
        setUserSubscriptions,
        onlyMySubs,
        setOnlyMySubs,
        toggleOnlyMySubs,
        openRatingModal: (target) => setRatingTarget(target),
        friendGroups,
        addFriendGroup,
        updateFriendGroup,
        deleteFriendGroup,
        communityData,
        customCollections: communityData.customCollections || [],
        officialCollectionAdditions: communityData.officialCollectionAdditions || {},
        saveCustomCollection,
        deleteCustomCollection,
        approveCustomCollection,
        promoteCustomCollection,
        addMovieToOfficialCollection,
        removeMovieFromOfficialCollection,
        upvoteCustomCollection,
        addCustomCollectionComment,
        deleteCustomCollectionComment,
        refreshCommunity,
        updateMediaStatus,
        submitRecommendation,
        updateRecommendation,
        deleteRecommendation,
        upvoteRecommendation,
        addRecommendationReply,
        deleteRecommendationReply,
        sendFriendRequest,
        acceptFriendRequest,
        declineFriendRequest,
        removeFriend,
        searchUsers,
        openAvatarPicker: () => setIsAvatarPickerOpen(true),
        closeAvatarPicker: () => setIsAvatarPickerOpen(false),
        currentUserAvatar,
        updateUserAvatar,
        showToast,
        confirmDialog,
        isOfflineSnapshot,
      }}
    >
      {children}

      {selectedMedia && (
        <MediaModal
          media={selectedMedia}
          onClose={() => setSelectedMedia(null)}
        />
      )}

      {isSearchOpen && (
        <SearchModal
          isOpen={isSearchOpen}
          onClose={() => setIsSearchOpen(false)}
          onSelectMedia={(item) => setSelectedMedia(item)}
          initialMode={searchInitialMode}
        />
      )}

      {isSubsOpen && (
        <SubscriptionModal
          isOpen={isSubsOpen}
          onClose={() => setIsSubsOpen(false)}
          selectedSubscriptions={userSubscriptions}
          onSave={setUserSubscriptions}
        />
      )}

      {ratingTarget && (
        <QuickRatingModal
          target={ratingTarget}
          onClose={() => setRatingTarget(null)}
          onSaveRating={handleSaveRating}
          onRemoveWatched={handleRemoveWatched}
        />
      )}

      {isAvatarPickerOpen && (
        <AvatarPickerModal
          isOpen={isAvatarPickerOpen}
          onClose={() => setIsAvatarPickerOpen(false)}
          currentAvatar={currentUserAvatar}
          userName={session?.user?.name || "Kino-Fan"}
          onSave={updateUserAvatar}
        />
      )}

      <ConfirmDialogModal
        request={activeConfirm?.request ?? null}
        onResolve={handleResolveConfirm}
      />

      <ToastStack
        toasts={toasts}
        onDismiss={dismissToast}
        onPauseChange={handleToastPauseChange}
      />
    </MediaContext.Provider>
  );
}

export function useMedia() {
  const ctx = useContext(MediaContext);
  if (!ctx) {
    throw new Error("useMedia must be used within MediaProvider");
  }
  return ctx;
}
