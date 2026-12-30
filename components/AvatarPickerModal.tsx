"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import { CHARACTER_AVATARS, CharacterAvatar } from "@/lib/avatars";
import type { PersonSearchResult } from "@/lib/tmdb";
import { BottomSheetDialog } from "./BottomSheetDialog";
import {
  X,
  Check,
  Search,
  Link as LinkIcon,
  RotateCcw,
  Film,
  Tv,
  Clapperboard,
  User,
  Shield,
  Loader2,
  Star,
} from "lucide-react";

interface AvatarPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentAvatar: string | null;
  userName?: string;
  onSave: (avatarUrl: string | null) => Promise<void>;
}

type TabType = "all" | "series" | "movies" | "scifi_heroes" | "directors" | "search" | "custom";

export function AvatarPickerModal({
  isOpen,
  onClose,
  currentAvatar,
  userName = "Kino-Fan",
  onSave,
}: AvatarPickerModalProps) {
  const [selectedAvatar, setSelectedAvatar] = useState<string | null>(currentAvatar);
  const [activeTab, setActiveTab] = useState<TabType>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<PersonSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [customUrl, setCustomUrl] = useState("");
  const [customUrlError, setCustomUrlError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setSelectedAvatar(currentAvatar);
  }, [currentAvatar, isOpen]);

  // TMDB Person Live Search
  useEffect(() => {
    if (!searchQuery.trim() || activeTab !== "search") {
      setSearchResults([]);
      setSearching(false);
      return;
    }

    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(
          `/api/tmdb/search?type=person&q=${encodeURIComponent(searchQuery.trim())}`
        );
        if (res.ok) {
          const data = await res.json();
          setSearchResults(data.results || []);
        }
      } catch (err) {
        console.error("Person search failed:", err);
      } finally {
        setSearching(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [searchQuery, activeTab]);

  if (!isOpen) return null;

  const filteredAvatars = CHARACTER_AVATARS.filter((avatar) => {
    if (activeTab === "all") return true;
    return avatar.category === activeTab;
  });

  const ALLOWED_AVATAR_HOSTS = [
    "image.tmdb.org",
    "media.themoviedb.org",
    "lh3.googleusercontent.com",
  ];

  const handleApplyCustomUrl = () => {
    setCustomUrlError("");
    const trimmed = customUrl.trim();
    if (!trimmed || trimmed.length > 500) {
      setCustomUrlError("Bitte gib eine gültige HTTPS-URL (max. 500 Zeichen) ein.");
      return;
    }
    try {
      const parsed = new URL(trimmed);
      if (
        parsed.protocol !== "https:" ||
        !ALLOWED_AVATAR_HOSTS.includes(parsed.hostname.toLowerCase())
      ) {
        setCustomUrlError(
          "Aus Datenschutzgründen sind nur offizielle HTTPS-Bild-URLs von TMDB (image.tmdb.org) oder Google erlaubt."
        );
        return;
      }
      setSelectedAvatar(parsed.toString());
    } catch {
      setCustomUrlError("Ungültiges URL-Format.");
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave(selectedAvatar);
      onClose();
    } catch (err) {
      console.error("Failed to save avatar:", err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <BottomSheetDialog
      isOpen={isOpen}
      onClose={onClose}
      ariaLabel="Wähle dein Profilbild"
      maxWidthClass="max-w-3xl"
      panelClassName="bg-card border-0 sm:border sm:border-border max-h-[90dvh] text-foreground"
    >
      {/* Header */}
      <div className="p-5 sm:p-6 border-b border-border flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-primary-soft border border-primary/30 flex items-center justify-center text-primary-text">
            <User className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-black text-foreground flex items-center gap-2">
              <span>Wähle dein Profilbild</span>
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Legendäre Charaktere aus Filmen & Serien oder freie Schauspielersuche
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Schließen"
          className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 flex items-center justify-center p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted transition cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

        {/* Current Avatar Banner & Tabs */}
        <div className="px-5 sm:px-6 py-4 bg-secondary/70 border-b border-border flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="relative w-14 h-14 rounded-2xl overflow-hidden border-2 border-primary/60 bg-muted flex-shrink-0 flex items-center justify-center">
              {selectedAvatar ? (
                <Image
                  src={selectedAvatar}
                  alt={userName}
                  fill
                  sizes="56px"
                  className="object-cover"
                />
              ) : (
                <div className="w-full h-full bg-primary flex items-center justify-center text-primary-foreground font-black text-xl">
                  {userName.slice(0, 1).toUpperCase()}
                </div>
              )}
            </div>
            <div>
              <p className="text-xs font-bold text-foreground">Aktuelle Vorschau</p>
              <p className="text-[11px] text-muted-foreground">
                {selectedAvatar ? "Charakter-Avatar aktiv" : "Standard-Buchstabe"}
              </p>
              {selectedAvatar && (
                <button
                  type="button"
                  onClick={() => setSelectedAvatar(null)}
                  className="min-h-[44px] sm:min-h-0 text-[11px] text-rose-700 dark:text-rose-300 hover:underline flex items-center gap-1 mt-0.5 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Bild entfernen (Standard)</span>
                </button>
              )}
            </div>
          </div>

          {/* Legal / TMDB note */}
          <div className="text-[11px] text-muted-foreground bg-card border border-border rounded-xl px-3 py-2 flex items-center gap-2 max-w-sm">
            <Shield className="w-4 h-4 text-emerald-700 dark:text-emerald-300 flex-shrink-0" />
            <span>
              Offizielle TMDB-Character-Bilder für private Profile in CineCircle.
            </span>
          </div>
        </div>

        {/* Category Pills Navigation */}
        <div className="px-5 sm:px-6 pt-3 pb-2 border-b border-border flex items-center gap-1.5 overflow-x-auto no-scrollbar scroll-fade-x">
          {[
            { id: "all", label: "Alle", icon: Film },
            { id: "series", label: "Serien", icon: Tv },
            { id: "movies", label: "Filme", icon: Clapperboard },
            { id: "scifi_heroes", label: "Sci-Fi & Helden", icon: Star },
            { id: "directors", label: "Regie", icon: User },
            { id: "search", label: "TMDB Suche", icon: Search },
            { id: "custom", label: "Eigene URL", icon: LinkIcon },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as TabType)}
                className={`min-h-[44px] sm:min-h-0 flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                  active
                    ? "bg-primary text-primary-foreground"
                    : "bg-secondary text-muted-foreground hover:text-foreground hover:bg-muted border border-border"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-5 sm:p-6 space-y-4">
          {/* 1. Predefined Grid (All / Series / Movies / Sci-Fi / Directors) */}
          {activeTab !== "search" && activeTab !== "custom" && (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
              {filteredAvatars.map((avatar) => {
                const isSelected = selectedAvatar === avatar.imageUrl;
                return (
                  <button
                    key={avatar.id}
                    type="button"
                    onClick={() => setSelectedAvatar(avatar.imageUrl)}
                    className={`group relative p-2.5 rounded-2xl border text-left transition flex items-center gap-3 cursor-pointer ${
                      isSelected
                        ? "bg-primary-soft border-primary"
                        : "bg-secondary/60 border-border hover:border-border-strong hover:bg-muted"
                    }`}
                  >
                    <div className="relative w-12 h-12 rounded-xl overflow-hidden flex-shrink-0 bg-muted border border-border">
                      <Image
                        src={avatar.imageUrl}
                        alt={avatar.name}
                        fill
                        sizes="48px"
                        className="object-cover group-hover:scale-105 transition"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-foreground truncate group-hover:text-primary-text transition">
                        {avatar.name}
                      </p>
                      <p className="text-[10px] text-muted-foreground truncate mt-0.5">
                        {avatar.roleOrMovie}
                      </p>
                    </div>
                    {isSelected && (
                      <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-xs">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* 2. TMDB Person Live Search */}
          {activeTab === "search" && (
            <div className="space-y-4">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="search"
                  enterKeyHint="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Schauspieler oder Regisseur suchen (z. B. Tom Cruise, Ryan Gosling, Christoph Waltz)..."
                  className="min-h-[44px] sm:min-h-0 w-full pl-10 pr-4 py-2.5 rounded-2xl bg-input border border-border text-foreground placeholder:text-muted-foreground text-xs focus:outline-hidden focus:border-primary transition"
                />
                {searching && (
                  <Loader2 className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 text-primary-text animate-spin" />
                )}
              </div>

              {searchQuery.trim() === "" ? (
                <div className="p-8 text-center text-muted-foreground text-xs">
                  Tippe den Namen eines beliebigen Stars ein, um offizielle TMDB-Fotos zu finden.
                </div>
              ) : searchResults.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {searchResults.map((person) => {
                    const fullImg = `https://image.tmdb.org/t/p/w300${person.profilePath}`;
                    const isSelected = selectedAvatar === fullImg;
                    return (
                      <button
                        key={person.id}
                        type="button"
                        onClick={() => setSelectedAvatar(fullImg)}
                        className={`group relative p-2.5 rounded-2xl border text-left transition flex items-center gap-3 cursor-pointer ${
                          isSelected
                            ? "bg-primary-soft border-primary"
                            : "bg-secondary/60 border-border hover:border-border-strong hover:bg-muted"
                        }`}
                      >
                        <div className="relative w-12 h-12 rounded-xl overflow-hidden flex-shrink-0 bg-muted border border-border">
                          <Image
                            src={fullImg}
                            alt={person.name}
                            fill
                            sizes="48px"
                            className="object-cover group-hover:scale-105 transition"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-foreground truncate group-hover:text-primary-text transition">
                            {person.name}
                          </p>
                          <p className="text-[10px] text-muted-foreground truncate mt-0.5">
                            {person.knownFor || "Schauspieler"}
                          </p>
                        </div>
                        {isSelected && (
                          <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-xs">
                            <Check className="w-3 h-3 stroke-[3]" />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              ) : !searching ? (
                <div className="p-8 text-center text-muted-foreground text-xs">
                  Keine Personen mit Foto für &quot;{searchQuery}&quot; gefunden.
                </div>
              ) : null}
            </div>
          )}

          {/* 3. Custom Image URL */}
          {activeTab === "custom" && (
            <div className="p-6 rounded-2xl bg-secondary/60 border border-border space-y-4 max-w-xl mx-auto text-center">
              <LinkIcon className="w-8 h-8 text-primary-text mx-auto opacity-80" />
              <div>
                <h3 className="text-sm font-bold text-foreground">Offizielle TMDB / Google Bild-URL einfügen</h3>
                <p className="text-xs text-muted-foreground mt-1">
                  Füge einen direkten HTTPS-Link von <code className="text-primary-text">image.tmdb.org</code> oder <code className="text-primary-text">lh3.googleusercontent.com</code> ein.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="url"
                  value={customUrl}
                  onChange={(e) => {
                    setCustomUrl(e.target.value);
                    if (customUrlError) setCustomUrlError("");
                  }}
                  placeholder="https://image.tmdb.org/t/p/w300/..."
                  className="min-h-[44px] sm:min-h-0 flex-1 px-4 py-2 rounded-xl bg-input border border-border text-foreground placeholder:text-muted-foreground text-xs focus:outline-hidden focus:border-primary"
                />
                <button
                  type="button"
                  onClick={handleApplyCustomUrl}
                  disabled={!customUrl.trim().startsWith("https://")}
                  className="min-h-[44px] sm:min-h-0 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground font-bold text-xs transition disabled:opacity-50 cursor-pointer"
                >
                  Vorschau
                </button>
              </div>
              {customUrlError && (
                <p className="text-xs text-rose-700 dark:text-rose-300 font-medium">{customUrlError}</p>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 sm:p-5 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:pb-5 border-t border-border bg-card flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] sm:min-h-0 px-4 py-2 rounded-xl text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted transition cursor-pointer"
          >
            Abbrechen
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="min-h-[44px] sm:min-h-0 flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground font-black text-xs transition disabled:opacity-50 cursor-pointer"
            >
              {saving ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Speichert...</span>
                </>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                  <span>Profilbild speichern</span>
                </>
              )}
            </button>
          </div>
        </div>
    </BottomSheetDialog>
  );
}
