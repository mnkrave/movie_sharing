"use client";

import React from "react";
import { useMedia } from "@/components/MediaContext";
import { MessageSquareQuote, Plus } from "lucide-react";
import { PullToRefresh } from "@/components/PullToRefresh";
import { RecommendationsFeed } from "@/components/RecommendationsFeed";

export default function FeedPage() {
  const { refreshCommunity, openSearch, showToast } = useMedia();

  const handlePullRefresh = async () => {
    try {
      await refreshCommunity();
      showToast("Feed aktualisiert!", { type: "success" });
    } catch {
      showToast("Konnte Feed nicht aktualisieren.", { type: "error" });
    }
  };

  return (
    <div className="min-h-[calc(100dvh-4rem)]">
      <PullToRefresh onRefresh={handlePullRefresh}>
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 md:py-10 space-y-6 md:space-y-8">
          <div className="flex flex-col lg:flex-row items-start lg:items-end justify-between gap-4 sm:gap-6 pb-4 border-b border-border">
            <div className="space-y-1.5 max-w-xl">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary-text flex items-center gap-1.5">
                <MessageSquareQuote className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Community-Feed</span>
              </p>
              <h1 className="text-2xl sm:text-4xl font-black text-foreground tracking-tight">
                Empfehlungen von Freunden
              </h1>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                Finde heraus, was deine Freunde gerade feiern und wo du es mit Streaming oder VPN schauen kannst.
              </p>
            </div>

            <div className="flex items-center justify-end w-full lg:w-auto">
              <button
                type="button"
                onClick={openSearch}
                className="flex items-center justify-center gap-2 min-h-[44px] md:min-h-0 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground font-bold text-xs transition whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Titel empfehlen</span>
              </button>
            </div>
          </div>

          <RecommendationsFeed variant="full" defaultOnlyStreamable={true} />
        </div>
      </PullToRefresh>
    </div>
  );
}
