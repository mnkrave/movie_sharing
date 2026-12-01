"use client";

import React from "react";
import { Video } from "lucide-react";
import { isChristmasSeason } from "@/lib/advent";
import { FairyLightsGarland } from "./AdventThemeOrnament";

interface BrandLogoProps {
  size?: "sm" | "md";
}

/**
 * Shared CineCircle camera emblem that wears a festive Santa hat during Dec 1–27.
 */
export function BrandLogo({ size = "md" }: BrandLogoProps) {
  const showSantaHat = isChristmasSeason();

  const boxClass =
    size === "sm"
      ? "w-7 h-7 rounded-lg"
      : "w-9 h-9 rounded-xl shadow-sm group-hover:scale-105 transition";

  const iconClass = size === "sm" ? "w-4 h-4 fill-current" : "w-5 h-5 fill-current";

  const hatClass =
    size === "sm"
      ? "-top-2.5 -left-1.5 w-6 h-5"
      : "-top-3 -left-2 w-7 h-6";

  return (
    <span
      className={`relative inline-flex items-center justify-center bg-primary text-primary-foreground flex-shrink-0 ${boxClass}`}
    >
      <Video className={iconClass} aria-hidden="true" />
      {showSantaHat && (
        <svg
          viewBox="0 0 36 30"
          fill="none"
          aria-hidden="true"
          className={`pointer-events-none absolute ${hatClass} -rotate-[18deg] drop-shadow-xs`}
        >
          {/* Red felt cone */}
          <path
            d="M7 21C8.5 11.5 15 4.5 23.5 4C27.5 3.8 30 6.5 29.5 9.5C26 8.2 22.5 9.8 20.8 13C19.5 15.5 20.5 18.8 21.8 21H7Z"
            fill="#DC2626"
            stroke="#991B1B"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          {/* Subtle fabric highlight */}
          <path
            d="M11 18C12.2 12 16 7.5 21.5 6.5"
            stroke="#FCA5A5"
            strokeOpacity="0.65"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          {/* Fluffy white brim */}
          <rect
            x="4.5"
            y="19"
            width="20"
            height="6.2"
            rx="3.1"
            fill="#FFFAF5"
            stroke="#E7E0D6"
            strokeWidth="1"
          />
          {/* Pom-pom */}
          <circle
            cx="29.8"
            cy="9.2"
            r="3.4"
            fill="#FFFAF5"
            stroke="#E7E0D6"
            strokeWidth="1"
          />
        </svg>
      )}
    </span>
  );
}

interface BrandWordmarkProps {
  className?: string;
}

/**
 * Festive CineCircle wordmark with a glowing fairy-light garland during Dec 1–27.
 */
export function BrandWordmark({ className = "" }: BrandWordmarkProps) {
  const showLights = isChristmasSeason();

  return (
    <span className={`relative inline-flex items-center ${className}`}>
      {showLights && (
        <FairyLightsGarland
          variant="logo"
          className="absolute -top-3.5 -left-1 w-[calc(100%+0.5rem)] h-5"
        />
      )}
      <span className="relative z-10 text-lg sm:text-xl font-black tracking-tight text-foreground group-hover:text-primary-text transition">
        CineCircle
      </span>
    </span>
  );
}
