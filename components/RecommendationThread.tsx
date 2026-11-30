"use client";

import React, { useState, useRef, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useMedia } from "./MediaContext";
import { Send, Trash2, MessageSquare, X, Sparkles } from "lucide-react";

interface ReplyItem {
  id: string;
  recommendationId?: string;
  userId: string;
  userName: string;
  userImage?: string | null;
  text: string;
  createdAt: string;
}

interface RecommendationThreadProps {
  recommendationId: string;
  recAuthorName: string;
  recAuthorId?: string;
  replies?: ReplyItem[];
  onClose?: () => void;
}

export function RecommendationThread({
  recommendationId,
  recAuthorName,
  recAuthorId,
  replies = [],
  onClose,
}: RecommendationThreadProps) {
  const { data: session } = useSession();
  const {
    addRecommendationReply,
    deleteRecommendationReply,
    currentUserAvatar,
    communityData,
    showToast,
    confirmDialog,
  } = useMedia();

  const [replyText, setReplyText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const currentUserId = (session?.user as any)?.id;
  const currentUserName = session?.user?.name;

  useEffect(() => {
    // Only auto-focus on pointer-hover devices so mobile virtual keyboards don't hide existing replies
    if (
      inputRef.current &&
      typeof window !== "undefined" &&
      window.matchMedia("(hover: hover)").matches
    ) {
      inputRef.current.focus();
    }
  }, []);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) {
      showToast("Bitte logge dich ein, um eine Antwort zu schreiben!", {
        type: "info",
        actionLabel: "Einloggen",
        actionHref: "/login",
      });
      return;
    }
    const trimmed = replyText.trim();
    if (!trimmed || submitting) return;

    setSubmitting(true);
    await addRecommendationReply(recommendationId, trimmed);
    setReplyText("");
    setSubmitting(false);
  };

  const isReplyMine = (reply: ReplyItem) => {
    if (currentUserId && reply.userId === currentUserId) return true;
    if (currentUserName && reply.userName.toLowerCase() === currentUserName.toLowerCase()) return true;
    return false;
  };

  const isReplyAuthorOfRec = (reply: ReplyItem) => {
    if (recAuthorId && reply.userId === recAuthorId) return true;
    if (recAuthorName && reply.userName.toLowerCase() === recAuthorName.toLowerCase()) return true;
    return false;
  };

  const formatTimestamp = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      const now = new Date();
      const diffMs = now.getTime() - d.getTime();
      const diffMins = Math.floor(diffMs / (1000 * 60));
      const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
      const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

      if (diffMins < 1) return "Gerade eben";
      if (diffMins < 60) return `vor ${diffMins}m`;
      if (diffHours < 24) return `vor ${diffHours}h`;
      if (diffDays === 1) return "Gestern";
      if (diffDays < 7) return `vor ${diffDays}d`;
      return d.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" });
    } catch {
      return "";
    }
  };

  return (
    <div className="mt-3 p-4 rounded-2xl bg-card border border-border space-y-3.5 shadow-sm animate-in fade-in slide-in-from-top-1 duration-200">
      {/* Header */}
      <div className="flex items-center justify-between pb-2 border-b border-border">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-3.5 h-3.5 text-purple-700 dark:text-purple-300" />
          <span className="text-xs font-bold text-foreground tabular-nums">
            Diskussion / Antworten ({replies.length})
          </span>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 flex items-center justify-center text-muted-foreground hover:text-foreground p-1 rounded-lg hover:bg-muted transition cursor-pointer"
            title="Thread schließen"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Replies List */}
      <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
        {replies.length === 0 ? (
          <div className="py-4 text-center text-xs text-muted-foreground italic">
            Noch keine Antworten. Schreib als Erste(r) eine Nachricht an @{recAuthorName}!
          </div>
        ) : (
          replies.map((rep) => {
            const mine = isReplyMine(rep);
            const isAuthor = isReplyAuthorOfRec(rep);
            const authorImg = mine
              ? currentUserAvatar || rep.userImage
              : rep.userImage ||
                communityData.friends.find(
                  (f) => f.name === rep.userName || f.id === rep.userId
                )?.image;

            return (
              <div
                key={rep.id}
                className={`p-3 rounded-xl border flex items-start justify-between gap-3 group transition ${
                  mine
                    ? "bg-purple-500/10 border-purple-500/30"
                    : "bg-secondary/70 border-border hover:border-border-strong"
                }`}
              >
                <div className="flex items-start gap-2.5 min-w-0 flex-1">
                  {authorImg ? (
                    <div className="relative w-6 h-6 rounded-full overflow-hidden border border-purple-500/30 flex-shrink-0 mt-0.5">
                      <Image
                        src={authorImg}
                        alt={rep.userName}
                        fill
                        sizes="24px"
                        className="object-cover"
                      />
                    </div>
                  ) : (
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0 mt-0.5 shadow-xs ${
                        mine
                          ? "bg-purple-600 text-white"
                          : "bg-primary text-primary-foreground"
                      }`}
                    >
                      {rep.userName.slice(0, 1)}
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <Link
                        href={mine ? "/profile" : `/friends/${encodeURIComponent(rep.userId || rep.userName)}`}
                        className="text-xs font-bold text-foreground hover:text-primary-text transition-colors truncate"
                      >
                        {rep.userName}
                      </Link>
                      {mine && (
                        <span className="text-[9px] px-1 py-0.2 rounded bg-purple-500/15 text-purple-700 dark:text-purple-300 font-bold border border-purple-500/30">
                          Du
                        </span>
                      )}
                      {isAuthor && (
                        <span className="text-[9px] px-1 py-0.2 rounded bg-primary-soft text-primary-text font-semibold border border-primary/30">
                          Ersteller
                        </span>
                      )}
                      <span className="text-[10px] text-muted-foreground">
                        {formatTimestamp(rep.createdAt)}
                      </span>
                    </div>

                    <p className="text-xs text-foreground mt-1 leading-relaxed break-words whitespace-pre-wrap">
                      {rep.text}
                    </p>
                  </div>
                </div>

                {mine && (
                  <button
                    type="button"
                    onClick={async () => {
                      const confirmed = await confirmDialog({
                        title: "Antwort löschen?",
                        message: "Möchtest du diese Antwort löschen?",
                        confirmLabel: "Löschen",
                        dangerous: true,
                      });
                      if (confirmed) {
                        deleteRecommendationReply(rep.id);
                      }
                    }}
                    className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 flex items-center justify-center text-muted-foreground hover:text-rose-700 dark:hover:text-rose-300 p-2 sm:p-1 rounded transition opacity-70 hover:opacity-100 flex-shrink-0 cursor-pointer"
                    title="Antwort löschen"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Input Form */}
      <form onSubmit={handleSend} className="pt-1 flex items-center gap-2">
        <input
          ref={inputRef}
          type="text"
          value={replyText}
          onChange={(e) => setReplyText(e.target.value)}
          placeholder={`Antwort an @${recAuthorName} schreiben...`}
          className="min-h-[44px] sm:min-h-0 flex-1 px-3.5 py-2 rounded-xl bg-input border border-border text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary"
          disabled={submitting}
        />
        <button
          type="submit"
          disabled={!replyText.trim() || submitting}
          className="min-h-[44px] sm:min-h-0 px-3.5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground text-xs font-bold transition disabled:opacity-40 flex items-center gap-1.5 cursor-pointer"
        >
          <Send className="w-3 h-3" />
          <span>{submitting ? "..." : "Senden"}</span>
        </button>
      </form>
    </div>
  );
}
