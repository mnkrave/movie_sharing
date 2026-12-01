"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Gift, Lock, Mail, Send, Sparkles, CheckCircle2 } from "lucide-react";
import { useMedia } from "./MediaContext";

interface NewsletterHistoryItem {
  campaignKey: string;
  sentCount: number;
  lastSentAt: string;
}

interface NewsletterStatusResponse {
  campaignKey: string;
  configured: boolean;
  fromEmail: string;
  totalRecipients: number;
  alreadySentCount: number;
  remainingCount: number;
  alreadyCompleted: boolean;
  history: NewsletterHistoryItem[];
  defaultChristmasPreset: {
    campaignKey: string;
    subject: string;
    previewLines: string[];
  };
}

export function AdminNewsletterCard() {
  const { confirmDialog, showToast } = useMedia();
  const [mode, setMode] = useState<"christmas" | "custom">("christmas");
  const [customCampaignKey, setCustomCampaignKey] = useState("cinecircle-update-1");
  const [customSubject, setCustomSubject] = useState("");
  const [customTitle, setCustomTitle] = useState("");
  const [customBody, setCustomBody] = useState("");
  const [customCtaLabel, setCustomCtaLabel] = useState("Jetzt entdecken");
  const [customCtaHref, setCustomCtaHref] = useState("/");
  const [statusData, setStatusData] = useState<NewsletterStatusResponse | null>(null);
  const [busyAction, setBusyAction] = useState<"send_test" | "send_all" | null>(null);

  const activeCampaignKey =
    mode === "christmas"
      ? statusData?.defaultChristmasPreset?.campaignKey || ""
      : customCampaignKey.trim().toLowerCase();

  const loadStatus = useCallback(async (campaignKey?: string) => {
    try {
      const qs = campaignKey ? `?campaignKey=${encodeURIComponent(campaignKey)}` : "";
      const res = await fetch(`/api/admin/newsletter${qs}`, { cache: "no-store" });
      if (res.ok) {
        const data: NewsletterStatusResponse = await res.json();
        setStatusData(data);
      }
    } catch (err) {
      console.error("Failed to fetch newsletter status:", err);
    }
  }, []);

  useEffect(() => {
    loadStatus(mode === "custom" ? customCampaignKey.trim().toLowerCase() : undefined);
  }, [loadStatus, mode, customCampaignKey]);

  const buildPayload = (action: "send_test" | "send_all") => ({
    mode,
    action,
    campaignKey: activeCampaignKey || undefined,
    confirm: action === "send_all",
    ...(mode === "custom"
      ? {
          subject: customSubject,
          title: customTitle,
          body: customBody,
          ctaLabel: customCtaLabel,
          ctaHref: customCtaHref,
        }
      : {}),
  });

  const handleAction = async (action: "send_test" | "send_all") => {
    if (action === "send_all") {
      if (statusData?.alreadyCompleted) {
        showToast("Diese Kampagne wurde bereits an alle Nutzer versendet.", { type: "info" });
        return;
      }
      const targetCount = statusData?.remainingCount ?? 0;
      const confirmed = await confirmDialog({
        title: "Newsletter einmalig an alle senden?",
        message: `Möchtest du die Kampagne „${activeCampaignKey}“ jetzt an ${targetCount} verbleibende Nutzer senden? Jede Kampagne ist pro Nutzer strikt auf 1 Versand gesperrt und kann danach nicht versehentlich doppelt verschickt werden.`,
        confirmLabel: `Jetzt an ${targetCount} senden`,
        cancelLabel: "Abbrechen",
      });
      if (!confirmed) return;
    }

    setBusyAction(action);
    try {
      const res = await fetch("/api/admin/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildPayload(action)),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(data.error || "Versand fehlgeschlagen.", { type: "error" });
        return;
      }

      if (action === "send_test") {
        showToast(`Test-Mail an ${data.sentTo} gesendet!`, { type: "success" });
      } else {
        showToast(
          `Kampagne gesendet: ${data.sentCount} zugestellt, ${data.skippedCount} übersprungen, ${data.failedCount} fehlgeschlagen.`,
          { type: data.failedCount > 0 ? "info" : "success" }
        );
        await loadStatus(activeCampaignKey || undefined);
      }
    } catch {
      showToast("Netzwerkfehler beim Newsletter-Versand.", { type: "error" });
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div className="bg-card border border-border rounded-3xl p-6 space-y-5 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-foreground flex items-center gap-2">
            <Mail className="w-5 h-5 text-primary-text" />
            <span>Newsletter &amp; Ankündigungen (Einmal-Versand)</span>
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Schicke formatierte Updates an alle aktiven Nutzer – mit DB-Sperre gegen versehentlichen Mehrfachversand.
          </p>
        </div>

        {statusData && (
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold self-start sm:self-auto ${
              statusData.alreadyCompleted
                ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30"
                : statusData.configured
                ? "bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30"
                : "bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30"
            }`}
          >
            {statusData.alreadyCompleted ? (
              <>
                <Lock className="w-3 h-3" aria-hidden="true" />
                <span>Bereits an alle versendet (gesperrt)</span>
              </>
            ) : statusData.configured ? (
              <>
                <Sparkles className="w-3 h-3" aria-hidden="true" />
                <span>Bereit ({statusData.fromEmail})</span>
              </>
            ) : (
              <span>RESEND_API_KEY fehlt</span>
            )}
          </span>
        )}
      </div>

      {/* Mode Switch: Christmas Preset vs Custom Reusable Campaign */}
      <div className="inline-flex items-center p-1 rounded-xl bg-muted border border-border">
        <button
          type="button"
          onClick={() => setMode("christmas")}
          className={`min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
            mode === "christmas"
              ? "bg-card text-foreground shadow-xs border border-border"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Gift className="w-3.5 h-3.5 text-primary-text" aria-hidden="true" />
          <span>Weihnachts-Special</span>
        </button>
        <button
          type="button"
          onClick={() => setMode("custom")}
          className={`min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
            mode === "custom"
              ? "bg-card text-foreground shadow-xs border border-border"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Mail className="w-3.5 h-3.5 text-primary-text" aria-hidden="true" />
          <span>Eigene Ankündigung</span>
        </button>
      </div>

      {statusData && (
        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="p-3 rounded-2xl bg-muted/60 border border-border">
            <div className="text-lg font-black text-foreground tabular-nums">
              {statusData.totalRecipients}
            </div>
            <div className="text-[11px] text-muted-foreground">Aktive Empfänger</div>
          </div>
          <div className="p-3 rounded-2xl bg-muted/60 border border-border">
            <div className="text-lg font-black text-emerald-700 dark:text-emerald-300 tabular-nums">
              {statusData.alreadySentCount}
            </div>
            <div className="text-[11px] text-muted-foreground">Bereits gesendet</div>
          </div>
          <div className="p-3 rounded-2xl bg-muted/60 border border-border">
            <div className="text-lg font-black text-primary-text tabular-nums">
              {statusData.remainingCount}
            </div>
            <div className="text-[11px] text-muted-foreground">Noch offen</div>
          </div>
        </div>
      )}

      {mode === "christmas" && statusData?.defaultChristmasPreset ? (
        <div className="p-4 rounded-2xl bg-muted/50 border border-border space-y-2 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-foreground">
              Betreff: {statusData.defaultChristmasPreset.subject}
            </span>
            <span className="font-mono text-[11px] px-2 py-0.5 rounded-md bg-card border border-border text-muted-foreground">
              ID: {statusData.defaultChristmasPreset.campaignKey}
            </span>
          </div>
          <ul className="list-disc list-inside space-y-1 text-muted-foreground leading-relaxed">
            {statusData.defaultChristmasPreset.previewLines.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <label className="space-y-1">
            <span className="font-bold text-foreground">Eindeutige Kampagnen-ID</span>
            <input
              type="text"
              value={customCampaignKey}
              onChange={(e) => setCustomCampaignKey(e.target.value)}
              placeholder="z. B. sommer-update-2027"
              className="w-full px-3 py-2 rounded-xl bg-input border border-border text-foreground font-mono"
            />
          </label>
          <label className="space-y-1">
            <span className="font-bold text-foreground">Betreff</span>
            <input
              type="text"
              value={customSubject}
              onChange={(e) => setCustomSubject(e.target.value)}
              placeholder="Betreffzeile der E-Mail"
              className="w-full px-3 py-2 rounded-xl bg-input border border-border text-foreground"
            />
          </label>
          <label className="space-y-1 sm:col-span-2">
            <span className="font-bold text-foreground">Überschrift in der E-Mail</span>
            <input
              type="text"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder="z. B. Neue Funktionen bei CineCircle"
              className="w-full px-3 py-2 rounded-xl bg-input border border-border text-foreground"
            />
          </label>
          <label className="space-y-1 sm:col-span-2">
            <span className="font-bold text-foreground">Nachrichtentext</span>
            <textarea
              rows={3}
              value={customBody}
              onChange={(e) => setCustomBody(e.target.value)}
              placeholder="Absätze einfach durch Leerzeile trennen..."
              className="w-full px-3 py-2 rounded-xl bg-input border border-border text-foreground"
            />
          </label>
          <label className="space-y-1">
            <span className="font-bold text-foreground">Button-Text</span>
            <input
              type="text"
              value={customCtaLabel}
              onChange={(e) => setCustomCtaLabel(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-input border border-border text-foreground"
            />
          </label>
          <label className="space-y-1">
            <span className="font-bold text-foreground">Interner Ziel-Pfad</span>
            <input
              type="text"
              value={customCtaHref}
              onChange={(e) => setCustomCtaHref(e.target.value)}
              placeholder="/advent oder /"
              className="w-full px-3 py-2 rounded-xl bg-input border border-border text-foreground font-mono"
            />
          </label>
        </div>
      )}

      <div className="flex flex-wrap gap-2.5">
        <button
          type="button"
          disabled={busyAction !== null}
          onClick={() => handleAction("send_test")}
          className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground font-bold text-xs transition disabled:opacity-50 cursor-pointer"
        >
          <Send className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{busyAction === "send_test" ? "Sendet..." : "Test-Mail an mich senden"}</span>
        </button>

        <button
          type="button"
          disabled={
            busyAction !== null ||
            Boolean(statusData?.alreadyCompleted) ||
            (statusData?.remainingCount ?? 0) === 0
          }
          onClick={() => handleAction("send_all")}
          className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-700 dark:text-emerald-300 font-bold text-xs transition disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
        >
          {statusData?.alreadyCompleted ? (
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <Mail className="w-3.5 h-3.5" aria-hidden="true" />
          )}
          <span>
            {busyAction === "send_all"
              ? "Versendet..."
              : statusData?.alreadyCompleted
              ? "Bereits an alle gesendet"
              : `Einmalig an alle senden (${statusData?.remainingCount ?? 0})`}
          </span>
        </button>
      </div>

      {statusData && statusData.history.length > 0 && (
        <div className="pt-2 border-t border-border/70 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
          <span className="font-semibold text-foreground">Bisherige Kampagnen:</span>
          {statusData.history.slice(0, 6).map((h) => (
            <span
              key={h.campaignKey}
              className="px-2 py-0.5 rounded-lg bg-muted border border-border font-mono tabular-nums"
            >
              {h.campaignKey} ({h.sentCount})
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
