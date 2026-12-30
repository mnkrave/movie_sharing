"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { useMedia } from "./MediaContext";
import { BrandLogo, BrandWordmark } from "./BrandLogo";
import { NavbarThemeToggle } from "./ThemeToggle";
import { isCurrentUserMatch } from "@/lib/auth-match";
import { isChristmasSeason } from "@/lib/advent";
import { SUPER_ADMIN_EMAIL } from "@/lib/constants";
import {
  Film,
  Search,
  Tv,
  Award,
  MessageSquareQuote,
  Users,
  Shield,
  LogIn,
  ChevronDown,
  Compass,
  Layers,
  Bookmark,
  Gift,
} from "lucide-react";

export function isDiscoverRoute(pathname: string | null): boolean {
  if (!pathname) return false;
  return (
    pathname === "/" ||
    pathname === "/movies" ||
    pathname === "/tv" ||
    pathname.startsWith("/collections") ||
    pathname === "/oscars" ||
    pathname === "/advent"
  );
}

const BASE_DISCOVER_ITEMS = [
  {
    href: "/collections",
    label: "Kollektionen",
    sub: "Filmreihen, Universen & Listen",
    icon: Layers,
  },
  {
    href: "/movies",
    label: "Top 250 Filme",
    sub: "Die besten Filme aller Zeiten",
    icon: Film,
  },
  {
    href: "/tv",
    label: "Top 250 Serien",
    sub: "Die besten TV-Serien",
    icon: Tv,
  },
  {
    href: "/oscars",
    label: "Oscar-Gewinner",
    sub: "Alle Bester-Film-Preisträger",
    icon: Award,
  },
] as const;

const ADVENT_DISCOVER_ITEM = {
  href: "/advent",
  label: "Adventskalender",
  sub: "24 Weihnachts-Filme & Specials",
  icon: Gift,
} as const;

export function Navbar() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const {
    openSearch,
    openSubscriptions,
    userSubscriptions,
    currentUserAvatar,
    communityData,
  } = useMedia();
  const pendingRequestsCount = communityData.friendRequests?.pendingReceived?.length || 0;
  const [discoverDropdownOpen, setDiscoverDropdownOpen] = useState(false);
  const discoverTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const discoverWrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDiscoverDropdownOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!discoverDropdownOpen) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (discoverWrapperRef.current && !discoverWrapperRef.current.contains(e.target as Node)) {
        setDiscoverDropdownOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDiscoverDropdownOpen(false);
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [discoverDropdownOpen]);

  const canHoverPreview = () =>
    typeof window !== "undefined" && window.matchMedia("(hover: hover)").matches;

  const handleDiscoverEnter = (e: React.PointerEvent) => {
    if (e.pointerType === "touch" || !canHoverPreview()) return;
    if (discoverTimeoutRef.current) clearTimeout(discoverTimeoutRef.current);
    setDiscoverDropdownOpen(true);
  };

  const handleDiscoverLeave = (e: React.PointerEvent) => {
    if (e.pointerType === "touch" || !canHoverPreview()) return;
    discoverTimeoutRef.current = setTimeout(() => {
      setDiscoverDropdownOpen(false);
    }, 180);
  };

  const handleDiscoverBlur = (e: React.FocusEvent<HTMLDivElement>) => {
    const next = e.relatedTarget as Node | null;
    if (!next || !discoverWrapperRef.current?.contains(next)) {
      setDiscoverDropdownOpen(false);
    }
  };

  const isAdmin =
    session?.user?.email?.toLowerCase() === SUPER_ADMIN_EMAIL ||
    (session?.user as any)?.role === "ADMIN";
  const discoverItems = isChristmasSeason()
    ? [...BASE_DISCOVER_ITEMS, ADVENT_DISCOVER_ITEM]
    : BASE_DISCOVER_ITEMS;

  const myUserId = (session?.user as any)?.id as string | undefined;
  const myWatchlistCount = session?.user
    ? communityData.mediaStatuses.filter(
        (m) =>
          m.status === "WATCHLIST" &&
          isCurrentUserMatch(
            { userId: myUserId, name: session.user?.name, email: session.user?.email },
            { userId: m.userId, userName: m.userName }
          )
      ).length
    : 0;

  const isDiscoverActive = isDiscoverRoute(pathname);
  const isWatchlistActive = pathname === "/my-list";
  const isRecsActive = pathname?.startsWith("/recommendations");
  const isFriendsActive = pathname?.startsWith("/friends");
  const isProfileActive = pathname === "/profile";

  return (
    <header className="sticky top-0 z-40 pt-[env(safe-area-inset-top)] bg-background/90 backdrop-blur-xl border-b border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Left: Brand Logo + Primary Navigation */}
        <div className="flex items-center gap-6 min-w-0">
          <Link href="/" className="flex items-center gap-2.5 group flex-shrink-0">
            <BrandLogo size="md" />
            <BrandWordmark />
          </Link>

          <nav aria-label="Hauptnavigation" className="hidden md:flex items-center gap-1">
            {/* Entdecken Dropdown */}
            <div
              ref={discoverWrapperRef}
              className="relative"
              onPointerEnter={handleDiscoverEnter}
              onPointerLeave={handleDiscoverLeave}
              onBlur={handleDiscoverBlur}
            >
              <button
                type="button"
                aria-expanded={discoverDropdownOpen}
                aria-controls="discover-menu"
                onClick={() => setDiscoverDropdownOpen((prev) => !prev)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                  isDiscoverActive
                    ? "bg-primary-soft text-primary-text border border-primary/30"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted border border-transparent"
                }`}
              >
                <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Entdecken</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-200 ${
                    discoverDropdownOpen ? "rotate-180" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>

              {discoverDropdownOpen && (
                <div className="absolute left-0 top-full pt-2 w-64 z-50">
                  <ul
                    id="discover-menu"
                    className="rounded-2xl bg-card border border-border shadow-xl p-1.5 space-y-0.5 animate-in fade-in"
                  >
                    {discoverItems.map((item) => {
                      const Icon = item.icon;
                      const active =
                        pathname === item.href ||
                        (item.href === "/collections" && pathname?.startsWith("/collections"));
                      return (
                        <li key={item.href}>
                          <Link
                            href={item.href}
                            aria-current={active ? "page" : undefined}
                            onClick={() => setDiscoverDropdownOpen(false)}
                            className={`flex items-start gap-3 p-2.5 rounded-xl transition ${
                              active
                                ? "bg-primary-soft text-foreground border border-primary/30"
                                : "text-foreground/85 hover:bg-muted hover:text-foreground border border-transparent"
                            }`}
                          >
                            <span className="p-2 rounded-lg bg-primary-soft text-primary-text flex-shrink-0">
                              <Icon className="w-4 h-4" aria-hidden="true" />
                            </span>
                            <span className="min-w-0">
                              <span className="block text-xs font-bold leading-tight">
                                {item.label}
                              </span>
                              <span className="block text-[11px] text-muted-foreground mt-0.5">
                                {item.sub}
                              </span>
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>

            {/* Watchlist */}
            <Link
              href="/my-list"
              aria-current={isWatchlistActive ? "page" : undefined}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                isWatchlistActive
                  ? "bg-primary-soft text-primary-text border border-primary/30"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted border border-transparent"
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Watchlist</span>
              {session?.user && myWatchlistCount > 0 && (
                <span className="hidden xl:inline-block px-1.5 py-0.5 rounded-full bg-muted text-foreground font-mono font-bold text-[10px] leading-none">
                  {myWatchlistCount}
                </span>
              )}
            </Link>

            {/* Empfehlungen */}
            <Link
              href="/recommendations"
              aria-current={isRecsActive ? "page" : undefined}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                isRecsActive
                  ? "bg-primary-soft text-primary-text border border-primary/30"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted border border-transparent"
              }`}
            >
              <MessageSquareQuote className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Empfehlungen</span>
            </Link>

            {/* Freunde */}
            <Link
              href="/friends"
              aria-current={isFriendsActive ? "page" : undefined}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                isFriendsActive
                  ? "bg-primary-soft text-primary-text border border-primary/30"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted border border-transparent"
              }`}
            >
              <Users className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Freunde</span>
              {pendingRequestsCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-primary text-primary-foreground font-black text-[10px] leading-none">
                  {pendingRequestsCount}
                </span>
              )}
            </Link>
          </nav>
        </div>

        {/* Right Controls (Search, Abos, Theme, Admin, Profile as Rightmost Item) */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={openSearch}
            title="Schnellsuche öffnen (⌘K)"
            aria-label="Schnellsuche öffnen"
            className="hidden md:flex items-center gap-2 px-2.5 lg:px-3 py-2 rounded-xl bg-card border border-border hover:border-border-strong text-muted-foreground hover:text-foreground text-xs font-medium transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Search className="w-3.5 h-3.5 text-primary-text" aria-hidden="true" />
            <span className="hidden lg:inline">Suchen…</span>
            <kbd className="hidden lg:inline-block px-1.5 py-0.5 text-[10px] bg-muted text-muted-foreground rounded border border-border font-mono">
              ⌘K
            </kbd>
          </button>

          <button
            type="button"
            onClick={openSubscriptions}
            title="Deine Streaming-Abos verwalten"
            aria-label={`Deine Streaming-Abos verwalten (${userSubscriptions.length} aktiv)`}
            className="hidden md:flex items-center justify-center gap-1.5 px-2.5 lg:px-3 py-2 rounded-xl bg-card border border-border hover:border-primary/40 text-foreground text-xs font-semibold transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Tv className="w-4 h-4 text-primary-text" aria-hidden="true" />
            <span className="hidden lg:inline">Abos</span>
            <span className="text-[11px] bg-primary-soft text-primary-text px-1.5 py-0.5 rounded font-mono font-bold leading-none tabular-nums">
              {userSubscriptions.length}
            </span>
          </button>

          <NavbarThemeToggle />

          {isAdmin && (
            <Link
              href="/admin"
              title="Admin-Verwaltung"
              aria-label="Admin-Verwaltung"
              aria-current={pathname?.startsWith("/admin") ? "page" : undefined}
              className={`hidden md:flex items-center justify-center size-9 rounded-xl border transition ${
                pathname?.startsWith("/admin")
                  ? "bg-primary-soft border-primary/40 text-primary-text"
                  : "bg-card border-border hover:border-border-strong text-muted-foreground hover:text-foreground"
              }`}
            >
              <Shield className="w-4 h-4" aria-hidden="true" />
            </Link>
          )}

          {/* Rightmost Nav Item: Profil (or Einloggen) */}
          {session?.user ? (
            <Link
              href="/profile"
              aria-current={isProfileActive ? "page" : undefined}
              className={`hidden md:flex items-center justify-center gap-2 p-1.5 pr-3 rounded-xl border text-xs font-semibold transition ${
                isProfileActive
                  ? "bg-primary-soft border-primary/40 text-primary-text"
                  : "bg-card border-border hover:border-border-strong text-foreground"
              }`}
            >
              {currentUserAvatar ? (
                <div className="relative w-6 h-6 rounded-lg overflow-hidden border border-primary/40 flex-shrink-0">
                  <Image
                    src={currentUserAvatar}
                    alt={session.user.name || "Profil"}
                    fill
                    sizes="24px"
                    className="object-cover"
                  />
                </div>
              ) : (
                <div className="w-6 h-6 rounded-lg bg-primary text-primary-foreground flex items-center justify-center font-extrabold text-[11px] flex-shrink-0">
                  {session.user.name?.slice(0, 1).toUpperCase() || "U"}
                </div>
              )}
              <span>Profil</span>
            </Link>
          ) : (
            <Link
              href="/login"
              className="hidden md:flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground text-xs font-bold transition shadow-sm"
            >
              <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Einloggen</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
