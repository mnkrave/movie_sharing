"use client";

import React, { useState } from "react";
import { X } from "lucide-react";
import { OFFICIAL_CATEGORY_META, type OfficialCategory } from "@/lib/collections";
import { useMedia } from "./MediaContext";

export function useOfficialPromote() {
  const { promoteCustomCollection, showToast } = useMedia();
  const [promotingId, setPromotingId] = useState<string | null>(null);

  const handlePromote = async (
    collectionId: string,
    officialCategory: OfficialCategory | null
  ) => {
    if (promotingId) return;
    setPromotingId(collectionId);
    try {
      const res = await promoteCustomCollection(collectionId, officialCategory);
      if (res.ok) {
        showToast(res.message || "Offizieller Status aktualisiert.", { type: "success" });
      } else {
        showToast(res.error || "Aktion fehlgeschlagen.", { type: "error" });
      }
    } finally {
      setPromotingId(null);
    }
  };

  return { promotingId, handlePromote };
}

interface OfficialPromoteButtonsProps {
  collectionId: string;
  currentCategory?: OfficialCategory | null;
  promotingId: string | null;
  onPromote: (collectionId: string, category: OfficialCategory | null) => void;
  variant?: "queue" | "card" | "detail";
}

const CATEGORIES: OfficialCategory[] = ["franchise", "director"];

export function OfficialPromoteButtons({
  collectionId,
  currentCategory = null,
  promotingId,
  onPromote,
  variant = "card",
}: OfficialPromoteButtonsProps) {
  const isBusy =
    variant === "card" || variant === "queue"
      ? promotingId === collectionId
      : Boolean(promotingId);

  const isCompact = variant === "card";

  return (
    <div className={isCompact ? "flex flex-wrap items-center gap-1.5" : "flex flex-wrap items-center gap-2"}>
      {CATEGORIES.map((cat) => {
        const meta = OFFICIAL_CATEGORY_META[cat];
        const isActive = currentCategory === cat;

        const label =
          variant === "queue"
            ? `${meta.icon} Offiziell: ${meta.label}`
            : variant === "detail"
            ? `${meta.icon} ${meta.longLabel}`
            : `${meta.icon} ${meta.label}`;

        let colorClass = "";
        if (isCompact) {
          colorClass = isActive
            ? "bg-primary-soft border-primary/40 text-primary-text cursor-default"
            : "bg-card border-border text-foreground hover:border-primary/40 hover:text-primary-text hover:bg-muted";
        } else {
          colorClass = isActive
            ? "bg-primary-soft border-primary/40 text-primary-text cursor-default"
            : cat === "franchise"
            ? "bg-primary hover:bg-primary-hover border-primary text-primary-foreground"
            : "bg-card hover:bg-muted border-border-strong text-foreground hover:border-primary/40";
        }

        return (
          <button
            key={cat}
            type="button"
            disabled={isBusy || isActive}
            onClick={() => onPromote(collectionId, cat)}
            className={`min-h-[44px] sm:min-h-0 border transition cursor-pointer disabled:opacity-50 ${
              isCompact
                ? "px-2.5 py-1.5 sm:px-2 sm:py-1 rounded-lg text-[11px] sm:text-[10px] font-bold"
                : "px-3.5 py-2 sm:py-1.5 rounded-xl text-xs font-black flex items-center gap-1"
            } ${colorClass}`}
          >
            <span>{label}</span>
          </button>
        );
      })}

      {variant !== "queue" && currentCategory && (
        <button
          type="button"
          disabled={isBusy}
          onClick={() => onPromote(collectionId, null)}
          title="Aus offiziellen Listen entfernen"
          aria-label="Aus offiziellen Listen entfernen"
          className={
            isCompact
              ? "min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 flex items-center justify-center p-1.5 sm:p-1 rounded-lg bg-card border border-border text-muted-foreground hover:text-rose-700 dark:hover:text-rose-300 hover:border-rose-500/40 hover:bg-rose-500/10 transition cursor-pointer disabled:opacity-50"
              : "min-h-[44px] sm:min-h-0 px-3 py-2 sm:py-1.5 rounded-xl bg-card hover:bg-rose-500/10 text-muted-foreground hover:text-rose-700 dark:hover:text-rose-300 border border-border hover:border-rose-500/40 text-xs font-bold flex items-center gap-1 transition cursor-pointer disabled:opacity-50"
          }
        >
          <X className={isCompact ? "w-3.5 h-3.5 sm:w-3 sm:h-3" : "w-3.5 h-3.5"} />
          {!isCompact && <span>Entfernen</span>}
        </button>
      )}
    </div>
  );
}
