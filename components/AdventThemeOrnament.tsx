"use client";

import React, { useId } from "react";
import type { AdventMotifKey } from "@/lib/advent";

interface FairyLightsGarlandProps {
  variant?: "logo" | "card" | "modal" | "banner";
  className?: string;
}

const BULB_COLORS = ["#FBBF24", "#EF4444", "#22C55E", "#38BDF8", "#FDE047"];

export interface AdventMotifPlacement {
  corner: "top-right" | "bottom-right";
  positionClass: string;
  sizeClass: string;
  tiltClass: string;
}

const TOP_RIGHT_CLASS = "-top-4 -right-3 sm:-top-5 sm:-right-4";
const BOTTOM_RIGHT_CLASS = "-bottom-3 -right-3 sm:-bottom-4 sm:-right-4";

const MOTIF_PLACEMENT_OVERRIDES: Partial<
  Record<AdventMotifKey, Partial<AdventMotifPlacement>>
> = {
  elf: { corner: "top-right", positionClass: "-top-5 -right-3 sm:-top-6 sm:-right-4", sizeClass: "w-12 h-12 sm:w-14 sm:h-14", tiltClass: "rotate-12" },
  bad_santa: { corner: "top-right", sizeClass: "w-11 h-11 sm:w-13 sm:h-13", tiltClass: "rotate-[18deg]" },
  muppets: { corner: "top-right", positionClass: "-top-5 -right-2.5 sm:-top-6 sm:-right-3", sizeClass: "w-11 h-11 sm:w-12 sm:h-12", tiltClass: "rotate-12" },
  polar_express: { corner: "top-right", sizeClass: "w-11 h-11 sm:w-13 sm:h-13", tiltClass: "-rotate-6" },
  grinch: { corner: "top-right", sizeClass: "w-11 h-11 sm:w-12 sm:h-12" },
  single_bells: { corner: "top-right", tiltClass: "-rotate-12" },
  christmas_vacation: { corner: "top-right", positionClass: "-top-3 -right-3 sm:-top-4 sm:-right-3", sizeClass: "w-11 h-11 sm:w-13 sm:h-13" },
  night_before: { corner: "top-right", positionClass: "-top-4 -right-2.5 sm:-top-5 sm:-right-3", tiltClass: "rotate-12" },
  love_actually: { corner: "top-right" },
  b99: { corner: "top-right" },
  himym: { positionClass: "-bottom-3.5 -right-3 sm:-bottom-4 sm:-right-4", sizeClass: "w-12 h-12 sm:w-14 sm:h-14", tiltClass: "-rotate-6" },
  die_hard: { sizeClass: "w-12 h-12 sm:w-14 sm:h-14", tiltClass: "rotate-3" },
  friends: { sizeClass: "w-11 h-11 sm:w-13 sm:h-13", tiltClass: "-rotate-6" },
  gremlins: { positionClass: "-bottom-3 -right-3 sm:-bottom-3.5 sm:-right-4", sizeClass: "w-12 h-12 sm:w-14 sm:h-14", tiltClass: "-rotate-6" },
  home_alone: { sizeClass: "w-11 h-11 sm:w-13 sm:h-13", tiltClass: "rotate-3" },
  home_alone_2: { sizeClass: "w-11 h-11 sm:w-13 sm:h-13", tiltClass: "rotate-3" },
  hoppenstedts: { sizeClass: "w-11 h-11 sm:w-13 sm:h-13", tiltClass: "-rotate-3" },
  klaus: { sizeClass: "w-11 h-11 sm:w-12 sm:h-12" },
  the_office: { tiltClass: "-rotate-6" },
  guardians: { sizeClass: "w-11 h-11 sm:w-12 sm:h-12", tiltClass: "-rotate-12" },
};

/**
 * Gives each of the 24 film/series props an organic corner placement (perched on top-right
 * for hats/bells/ornaments or resting over bottom-right for towers/houses/horns/mugs)
 * plus varied sizes & natural tilts so frames look handcrafted rather than stamped.
 */
export function getAdventMotifPlacement(motifKey: AdventMotifKey): AdventMotifPlacement {
  const override = MOTIF_PLACEMENT_OVERRIDES[motifKey];
  const corner = override?.corner ?? "bottom-right";
  return {
    corner,
    positionClass:
      override?.positionClass ?? (corner === "top-right" ? TOP_RIGHT_CLASS : BOTTOM_RIGHT_CLASS),
    sizeClass: override?.sizeClass ?? "w-10 h-10 sm:w-12 sm:h-12",
    tiltClass: override?.tiltClass ?? "rotate-6",
  };
}

interface GarlandBulb {
  cx: number;
  cy: number;
  color: string;
  delay: string;
}

interface GarlandConfig {
  viewBox: string;
  preserveAspectRatio?: "none";
  svgClass: string;
  wirePath: string;
  strokeWidth: number;
  wireOpacity: number;
  wireRoundCap?: boolean;
  glowR: number;
  glowOpacity: number;
  bulbRx: number;
  bulbRy: number;
  shineR: number;
  shineDx: number;
  shineDy: number;
  shineOpacity: number;
  socket: { w: number; h: number; dx: number; dy: number; rx: number; fill: string } | null;
  bulbs: GarlandBulb[];
}

function buildEvenBulbs(count: number, width: number): GarlandBulb[] {
  const step = width / (count + 1);
  return Array.from({ length: count }, (_, i) => ({
    cx: Math.round(step * (i + 1)),
    cy: i % 2 === 0 ? 13 : 15,
    color: BULB_COLORS[i % BULB_COLORS.length],
    delay: `${(i % 4) * 0.4}s`,
  }));
}

const GARLAND_CONFIG: Record<NonNullable<FairyLightsGarlandProps["variant"]>, GarlandConfig> = {
  logo: {
    viewBox: "0 0 150 24",
    svgClass: "",
    wirePath: "M2 7 C25 17, 50 13, 75 15 C100 17, 125 12, 148 7",
    strokeWidth: 1.6,
    wireOpacity: 0.85,
    wireRoundCap: true,
    glowR: 5.5,
    glowOpacity: 0.28,
    bulbRx: 2.4,
    bulbRy: 3.2,
    shineR: 0.8,
    shineDx: -0.7,
    shineDy: -1,
    shineOpacity: 0.85,
    socket: { w: 2.6, h: 2, dx: -1.3, dy: -4.2, rx: 0.5, fill: "#1F2937" },
    bulbs: [
      { cx: 14, cy: 13, color: "#EF4444", delay: "0s" },
      { cx: 34, cy: 16, color: "#FBBF24", delay: "0.4s" },
      { cx: 56, cy: 14, color: "#22C55E", delay: "0.8s" },
      { cx: 78, cy: 16, color: "#38BDF8", delay: "1.2s" },
      { cx: 100, cy: 13, color: "#EF4444", delay: "0.2s" },
      { cx: 120, cy: 15, color: "#FBBF24", delay: "0.7s" },
      { cx: 138, cy: 11, color: "#22C55E", delay: "1.1s" },
    ],
  },
  banner: {
    viewBox: "0 0 900 28",
    preserveAspectRatio: "none",
    svgClass: "w-full h-6",
    wirePath: "M0 6 Q 75 20 150 8 T 300 8 T 450 8 T 600 8 T 750 8 T 900 6",
    strokeWidth: 2.4,
    wireOpacity: 0.95,
    glowR: 8,
    glowOpacity: 0.32,
    bulbRx: 3.4,
    bulbRy: 4.6,
    shineR: 1.1,
    shineDx: -0.9,
    shineDy: -1.3,
    shineOpacity: 0.9,
    socket: null,
    bulbs: Array.from({ length: 18 }, (_, i) => ({
      cx: 25 + i * 50,
      cy: i % 2 === 0 ? 13 : 11,
      color: BULB_COLORS[i % BULB_COLORS.length],
      delay: `${(i % 5) * 0.35}s`,
    })),
  },
  modal: {
    viewBox: "0 0 380 30",
    preserveAspectRatio: "none",
    svgClass: "w-full h-7",
    wirePath: "M0 6 Q 95 20 190 10 T 380 6",
    strokeWidth: 3,
    wireOpacity: 0.95,
    wireRoundCap: true,
    glowR: 9,
    glowOpacity: 0.36,
    bulbRx: 3.8,
    bulbRy: 5.2,
    shineR: 1.2,
    shineDx: -1,
    shineDy: -1.5,
    shineOpacity: 0.92,
    socket: { w: 4, h: 2.6, dx: -2, dy: -6.2, rx: 0.8, fill: "#1E293B" },
    bulbs: buildEvenBulbs(11, 380),
  },
  card: {
    viewBox: "0 0 180 26",
    preserveAspectRatio: "none",
    svgClass: "w-full h-5",
    wirePath: "M0 6 Q 45 20 90 10 T 180 6",
    strokeWidth: 2.4,
    wireOpacity: 0.95,
    wireRoundCap: true,
    glowR: 7.5,
    glowOpacity: 0.36,
    bulbRx: 3.1,
    bulbRy: 4.2,
    shineR: 1,
    shineDx: -1,
    shineDy: -1.5,
    shineOpacity: 0.92,
    socket: { w: 3.2, h: 2.2, dx: -1.6, dy: -5, rx: 0.8, fill: "#1E293B" },
    bulbs: buildEvenBulbs(7, 180),
  },
};

/**
 * Glowing string of Christmas fairy lights with subtle alternating twinkle.
 */
export function FairyLightsGarland({
  variant = "card",
  className = "",
}: FairyLightsGarlandProps) {
  const cfg = GARLAND_CONFIG[variant];
  return (
    <svg
      viewBox={cfg.viewBox}
      preserveAspectRatio={cfg.preserveAspectRatio}
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none ${cfg.svgClass} ${className}`.trim()}
    >
      <path
        d={cfg.wirePath}
        stroke="#14532D"
        strokeWidth={cfg.strokeWidth}
        strokeLinecap={cfg.wireRoundCap ? "round" : undefined}
        opacity={cfg.wireOpacity}
      />
      {cfg.bulbs.map((b, i) => (
        <g key={i} className="fairy-bulb-twinkle" style={{ animationDelay: b.delay }}>
          <circle cx={b.cx} cy={b.cy} r={cfg.glowR} fill={b.color} opacity={cfg.glowOpacity} />
          {cfg.socket && (
            <rect
              x={b.cx + cfg.socket.dx}
              y={b.cy + cfg.socket.dy}
              width={cfg.socket.w}
              height={cfg.socket.h}
              rx={cfg.socket.rx}
              fill={cfg.socket.fill}
            />
          )}
          <ellipse cx={b.cx} cy={b.cy} rx={cfg.bulbRx} ry={cfg.bulbRy} fill={b.color} />
          <circle
            cx={b.cx + cfg.shineDx}
            cy={b.cy + cfg.shineDy}
            r={cfg.shineR}
            fill="#FFFFFF"
            opacity={cfg.shineOpacity}
          />
        </g>
      ))}
    </svg>
  );
}

function VerticalFairyStrand({ side }: { side: "left" | "right" }) {
  const bulbs = Array.from({ length: 7 }, (_, i) => ({
    color: BULB_COLORS[(i + (side === "right" ? 2 : 0)) % BULB_COLORS.length],
    delay: `${(i % 4) * 0.45}s`,
    offsetClass: i % 2 === 0 ? "translate-x-0.5" : "-translate-x-0.5",
  }));

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute ${
        side === "left" ? "left-0.5" : "right-0.5"
      } inset-y-7 w-4 flex flex-col items-center justify-between py-1`}
    >
      <svg
        viewBox="0 0 16 400"
        preserveAspectRatio="none"
        fill="none"
        className="absolute inset-0 w-full h-full"
      >
        <path
          d={
            side === "left"
              ? "M5 0 Q 13 50 5 100 T 5 200 T 5 300 T 5 400"
              : "M11 0 Q 3 50 11 100 T 11 200 T 11 300 T 11 400"
          }
          stroke="#14532D"
          strokeWidth="2.4"
          strokeLinecap="round"
          opacity="0.92"
        />
      </svg>
      {bulbs.map((b, idx) => (
        <svg
          key={idx}
          viewBox="0 0 18 18"
          fill="none"
          className={`relative z-10 w-3.5 h-3.5 fairy-bulb-twinkle ${b.offsetClass}`}
          style={{ animationDelay: b.delay }}
        >
          <circle cx="9" cy="9" r="7.5" fill={b.color} opacity="0.34" />
          <circle cx="9" cy="9" r="3.6" fill={b.color} />
          <circle cx="7.8" cy="7.7" r="1.1" fill="#FFFFFF" opacity="0.92" />
        </svg>
      ))}
    </div>
  );
}

/**
 * Full 4-sided glowing fairy-light perimeter wrap around the Advent Quick-Overview modal.
 */
export function FairyLightsPerimeterFrame() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-30">
      <div className="absolute top-0 inset-x-0">
        <FairyLightsGarland variant="modal" />
      </div>
      <VerticalFairyStrand side="left" />
      <VerticalFairyStrand side="right" />
      <div className="absolute bottom-0 inset-x-0">
        <FairyLightsGarland variant="modal" className="rotate-180" />
      </div>
    </div>
  );
}

const HEART_PATH =
  "M20 29.5C20 29.5 12.5 24.4 12.5 19.6C12.5 17.2 14.5 15.6 16.7 15.6C18.1 15.6 19.3 16.4 20 17.4C20.7 16.4 21.9 15.6 23.3 15.6C25.5 15.6 27.5 17.2 27.5 19.6C27.5 24.4 20 29.5 20 29.5Z";

/**
 * Dimensional, 3D-shaded floating SVG Easter-egg ornaments tailored to each Advent entry.
 */
export function AdventMotifSvg({
  motifKey,
  className = "w-8 h-8",
}: {
  motifKey: AdventMotifKey;
  className?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const grad = (name: string) => `${uid}_${name}`;

  switch (motifKey) {
    case "himym":
      // 3D Glossy Blue French Horn + Yellow Umbrella
      return (
        <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" className={className}>
          <defs>
            <linearGradient id={grad("blue")} x1="6" y1="4" x2="32" y2="30" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#93C5FD" />
              <stop offset="45%" stopColor="#2563EB" />
              <stop offset="100%" stopColor="#1E3A8A" />
            </linearGradient>
            <linearGradient id={grad("gold")} x1="22" y1="26" x2="36" y2="36" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="100%" stopColor="#CA8A04" />
            </linearGradient>
          </defs>
          <path
            d="M23 7C14 7 8 13 8 20.5C8 27 12.5 31.5 18.8 31.5C24.5 31.5 28.5 27.8 28.5 22.8C28.5 18.5 25.2 15.8 21.5 15.8C18.4 15.8 16.2 17.9 16.2 20.5C16.2 22.8 18 24.4 20.2 24.4"
            stroke={`url(#${grad("blue")})`}
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          <path
            d="M22.5 7.5C15 7.5 9.5 12.8 9.5 19.5"
            stroke="#DBEAFE"
            strokeWidth="1.2"
            strokeLinecap="round"
            opacity="0.85"
          />
          <path d="M22 7.2L32.5 3.5L30.2 12.5L22 7.2Z" fill={`url(#${grad("blue")})`} stroke="#BAE6FD" strokeWidth="1.1" strokeLinejoin="round" />
          <path d="M16 17.5H23" stroke="#60A5FA" strokeWidth="2.2" strokeLinecap="round" />
          {/* 3D Yellow Umbrella */}
          <path d="M24 31.5C25.5 26.8 34 26.8 35.5 31.5H24Z" fill={`url(#${grad("gold")})`} stroke="#854D0E" strokeWidth="1" />
          <path d="M29.8 31.5V36C29.8 37 28.6 37.3 28 36.6" stroke="#A16207" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );

    case "friends":
      // 3D Monica's Yellow Peephole Frame + Central Perk Ceramic Mug
      return (
        <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" className={className}>
          <defs>
            <linearGradient id={grad("gold")} x1="6" y1="4" x2="24" y2="28" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="100%" stopColor="#D97706" />
            </linearGradient>
          </defs>
          <rect x="6" y="4" width="18" height="24" rx="3" fill="#6B21A8" stroke={`url(#${grad("gold")})`} strokeWidth="3.2" />
          <rect x="8.5" y="6.5" width="13" height="19" rx="1.5" stroke="#FEF9C3" strokeWidth="0.8" opacity="0.7" />
          <circle cx="15" cy="14" r="3" fill="#FDE047" stroke="#A16207" strokeWidth="0.9" />
          {/* 3D White Central Perk Mug */}
          <rect x="19" y="19" width="13" height="14" rx="3" fill="#FFFFFF" stroke="#B45309" strokeWidth="1.4" />
          <rect x="20.5" y="20.5" width="3" height="10" rx="1.5" fill="#F1F5F9" />
          <path d="M32 22.5H34.5C36 22.5 36.8 23.8 36.8 25.5C36.8 27.2 36 28.5 34.5 28.5H32" stroke="#B45309" strokeWidth="1.8" />
          <path d="M22.2 26H28.8" stroke="#16A34A" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );

    case "die_hard":
      // 3D Lit Nakatomi Plaza + Hovering Mini Helicopter
      return (
        <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" className={className}>
          <defs>
            <linearGradient id={grad("blue")} x1="10" y1="10" x2="28" y2="36" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#3B82F6" />
              <stop offset="55%" stopColor="#1E3A8A" />
              <stop offset="100%" stopColor="#0F172A" />
            </linearGradient>
          </defs>
          <path d="M10 11L20 9L30 11V36H10V11Z" fill={`url(#${grad("blue")})`} stroke="#93C5FD" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M20 9V36" stroke="#60A5FA" strokeWidth="1" opacity="0.45" />
          <path d="M14 14H16.5M23.5 14H26M14 19H16.5M23.5 19H26M14 24H16.5M23.5 24H26M14 29H16.5M23.5 29H26" stroke="#FDE047" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="20" cy="17" r="2.6" fill="#EF4444" />
          <circle cx="20" cy="17" r="4.5" fill="#EF4444" opacity="0.25" />
          {/* 3D Mini Helicopter */}
          <path d="M22 4.5H36" stroke="#F8FAFC" strokeWidth="1.8" strokeLinecap="round" />
          <ellipse cx="29" cy="7.5" rx="4.2" ry="2.4" fill="#F59E0B" stroke="#FEF3C7" strokeWidth="0.9" />
          <circle cx="28" cy="7" r="0.9" fill="#BAE6FD" />
        </svg>
      );

    case "polar_express":
      // 3D Metallic Golden "Believe" Sleigh Bell
      return (
        <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" className={className}>
          <defs>
            <radialGradient id={grad("gold")} cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#FEF9C3" />
              <stop offset="45%" stopColor="#FBBF24" />
              <stop offset="100%" stopColor="#92400E" />
            </radialGradient>
          </defs>
          <path d="M20 3V9" stroke="#DC2626" strokeWidth="3.8" strokeLinecap="round" />
          <circle cx="20" cy="22" r="12.5" fill={`url(#${grad("gold")})`} stroke="#78350F" strokeWidth="1.5" />
          <ellipse cx="15" cy="15.5" rx="3.2" ry="1.8" transform="rotate(-30 15 15.5)" fill="#FFFFFF" opacity="0.7" />
          <circle cx="20" cy="20.5" r="2.8" fill="#451A03" />
          <path d="M20 23V30.5" stroke="#451A03" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );

    case "home_alone":
    case "home_alone_2":
      // 3D Snow-Roofed Red Brick House + Festive Wreath
      return (
        <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" className={className}>
          <defs>
            <linearGradient id={grad("red")} x1="6" y1="10" x2="34" y2="35" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#EF4444" />
              <stop offset="100%" stopColor="#991B1B" />
            </linearGradient>
          </defs>
          <path d="M5 19L20 6L35 19V35H5V19Z" fill={`url(#${grad("red")})`} stroke="#7F1D1D" strokeWidth="1.4" strokeLinejoin="round" />
          {/* Snow Roof */}
          <path d="M3.5 19L20 5L36.5 19" stroke="#FFFFFF" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="16" y="23" width="8" height="12" rx="1.2" fill="#15803D" stroke="#FDE68A" strokeWidth="1" />
          <rect x="8.5" y="21" width="5" height="5" rx="1" fill="#FEF08A" stroke="#92400E" strokeWidth="0.9" />
          <rect x="26.5" y="21" width="5" height="5" rx="1" fill="#FEF08A" stroke="#92400E" strokeWidth="0.9" />
          <circle cx="20" cy="15" r="2.6" fill="#22C55E" stroke="#DC2626" strokeWidth="1.2" />
        </svg>
      );

    case "the_office":
      // 3D White "World's Best Boss" Mug + Holly
      return (
        <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" className={className}>
          <rect x="8" y="10" width="19" height="23" rx="3.5" fill="#FFFFFF" stroke="#475569" strokeWidth="1.6" />
          <rect x="10.5" y="12.5" width="3.5" height="18" rx="1.75" fill="#E2E8F0" />
          <path d="M27 14.5H31C33 14.5 34.5 16.2 34.5 18.5V21.5C34.5 23.8 33 25.5 31 25.5H27" stroke="#475569" strokeWidth="2.2" />
          <path d="M12.5 19H22.5M14 23.5H21" stroke="#0F172A" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="12" cy="9" r="3" fill="#16A34A" />
          <circle cx="15.5" cy="8.5" r="1.8" fill="#EF4444" />
        </svg>
      );

    case "b99":
      // 3D Metallic Gold NYPD Detective Shield
      return (
        <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" className={className}>
          <defs>
            <linearGradient id={grad("gold")} x1="8" y1="4" x2="32" y2="36" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="50%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#92400E" />
            </linearGradient>
          </defs>
          <path
            d="M20 4L32 9.5V20C32 28 26.5 33.8 20 36.5C13.5 33.8 8 28 8 20V9.5L20 4Z"
            fill={`url(#${grad("gold")})`}
            stroke="#78350F"
            strokeWidth="1.5"
          />
          <circle cx="20" cy="19.5" r="6" fill="#1D4ED8" stroke="#FEF08A" strokeWidth="1.4" />
          <path d="M20 15.8L21.1 18.1H23.6L21.6 19.6L22.3 22L20 20.6L17.7 22L18.4 19.6L16.4 18.1H18.9L20 15.8Z" fill="#FEF08A" />
        </svg>
      );

    case "gremlins":
      // 3D Cute Gizmo with Big Ears & Santa Cap
      return (
        <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" className={className}>
          <defs>
            <radialGradient id={grad("gold")} cx="40%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#D97706" />
              <stop offset="100%" stopColor="#78350F" />
            </radialGradient>
          </defs>
          <ellipse cx="7.5" cy="20" rx="6" ry="3.8" transform="rotate(-12 7.5 20)" fill="#B45309" stroke="#FDE68A" strokeWidth="1.2" />
          <ellipse cx="32.5" cy="20" rx="6" ry="3.8" transform="rotate(12 32.5 20)" fill="#B45309" stroke="#FDE68A" strokeWidth="1.2" />
          <circle cx="20" cy="22" r="10.5" fill={`url(#${grad("gold")})`} stroke="#451A03" strokeWidth="1.2" />
          <ellipse cx="20" cy="24.5" rx="6.8" ry="5.5" fill="#FEF3C7" />
          <circle cx="16" cy="20.5" r="2.1" fill="#0F172A" />
          <circle cx="24" cy="20.5" r="2.1" fill="#0F172A" />
          <circle cx="15.3" cy="19.8" r="0.7" fill="#FFFFFF" />
          <circle cx="23.3" cy="19.8" r="0.7" fill="#FFFFFF" />
          <path d="M13 14L20 4L27 14H13Z" fill="#DC2626" stroke="#991B1B" strokeWidth="1.1" />
          <rect x="11.5" y="13" width="17" height="3.4" rx="1.7" fill="#FFFFFF" />
          <circle cx="20" cy="4" r="2.2" fill="#FFFFFF" />
        </svg>
      );

    case "grinch":
      // 3D Glossy Emerald Bauble with Glowing Red Heart
      return (
        <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" className={className}>
          <defs>
            <radialGradient id={grad("green")} cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#86EFAC" />
              <stop offset="50%" stopColor="#22C55E" />
              <stop offset="100%" stopColor="#14532D" />
            </radialGradient>
          </defs>
          <rect x="16.5" y="4" width="7" height="4.5" rx="1.3" fill="#FBBF24" stroke="#92400E" strokeWidth="1" />
          <circle cx="20" cy="22" r="13" fill={`url(#${grad("green")})`} stroke="#14532D" strokeWidth="1.5" />
          <ellipse cx="14.5" cy="15" rx="3" ry="1.8" transform="rotate(-35 14.5 15)" fill="#FFFFFF" opacity="0.6" />
          <path d={HEART_PATH} fill="#EF4444" stroke="#FFFFFF" strokeWidth="1.3" />
        </svg>
      );

    case "hoppenstedts":
      // 3D Retro Wood TV with Golden Lametta Tinsel
      return (
        <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" className={className}>
          <path d="M13 6L20 12L27 6" stroke="#E2E8F0" strokeWidth="2.2" strokeLinecap="round" />
          <rect x="5" y="12" width="30" height="22" rx="4" fill="#92400E" stroke="#FBBF24" strokeWidth="1.6" />
          <rect x="8.5" y="15.5" width="18" height="15" rx="2.5" fill="#0284C7" stroke="#BAE6FD" strokeWidth="1" />
          <path d="M12 16.5V29M17.5 16.5V29M23 16.5V29" stroke="#FDE047" strokeWidth="1.6" strokeDasharray="2.5 1.8" />
          <circle cx="30.5" cy="19.5" r="1.8" fill="#FBBF24" />
          <circle cx="30.5" cy="25.5" r="1.8" fill="#FBBF24" />
        </svg>
      );

    case "guardians":
      // 3D Awesome Mix Holiday Cassette
      return (
        <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" className={className}>
          <rect x="4" y="10" width="32" height="21" rx="3" fill="#1E293B" stroke="#F59E0B" strokeWidth="1.8" />
          <rect x="8" y="13.5" width="24" height="9" rx="1.5" fill="#F97316" />
          <circle cx="14" cy="18" r="2.6" fill="#0F172A" stroke="#FEF08A" strokeWidth="0.9" />
          <circle cx="26" cy="18" r="2.6" fill="#0F172A" stroke="#FEF08A" strokeWidth="0.9" />
          <path d="M11 27.5H29" stroke="#94A3B8" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );

    case "christmas_vacation":
      // 3D Tangled Glowing Fairy Bulbs
      return (
        <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" className={className}>
          <path d="M4 15C12 26 28 10 36 20" stroke="#15803D" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="11" cy="19" r="4.2" fill="#EF4444" stroke="#FCA5A5" strokeWidth="1" />
          <circle cx="20" cy="17.5" r="4.5" fill="#FACC15" stroke="#FEF9C3" strokeWidth="1" />
          <circle cx="29" cy="18.5" r="4.2" fill="#38BDF8" stroke="#BAE6FD" strokeWidth="1" />
          <circle cx="20" cy="28" r="3.6" fill="#22C55E" stroke="#BBF7D0" strokeWidth="1" />
        </svg>
      );

    case "love_actually":
      // 3D Cue Card with Glossy Red Heart
      return (
        <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" className={className}>
          <rect x="6" y="7" width="28" height="26" rx="3.5" fill="#FFFBEB" stroke="#DC2626" strokeWidth="2" />
          <path d={HEART_PATH} transform="translate(0 -2.6)" fill="#EF4444" />
          <path d="M11 29.5H29" stroke="#94A3B8" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );

    case "elf":
      // 3D Green Elf Hat with Yellow Band & Feather
      return (
        <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" className={className}>
          <defs>
            <linearGradient id={grad("green")} x1="8" y1="6" x2="32" y2="30" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#4ADE80" />
              <stop offset="100%" stopColor="#15803D" />
            </linearGradient>
          </defs>
          <path d="M7 27L20 5L33 27H7Z" fill={`url(#${grad("green")})`} stroke="#14532D" strokeWidth="1.5" strokeLinejoin="round" />
          <rect x="6" y="25.5" width="28" height="6.5" rx="3.25" fill="#FACC15" stroke="#B45309" strokeWidth="1.3" />
          <path d="M27 18C31 14 35 11 36 7C32 9 28 11.5 25.5 15.5" fill="#EF4444" stroke="#991B1B" strokeWidth="0.9" />
        </svg>
      );

    case "klaus":
      // 3D Red North Pole Mailbox
      return (
        <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" className={className}>
          <rect x="17" y="24" width="6" height="11" fill="#92400E" stroke="#451A03" strokeWidth="1.1" />
          <path d="M8 16C8 10.5 12 7 17 7H25C29.5 7 33 10.5 33 16V24H8V16Z" fill="#DC2626" stroke="#FEF3C7" strokeWidth="1.5" />
          <rect x="12" y="12" width="12" height="3" rx="1.2" fill="#FEF08A" />
          <circle cx="28" cy="16" r="2" fill="#FBBF24" />
        </svg>
      );

    case "holdovers":
    case "the_holiday":
      // 3D Glossy Winter Snowglobe
      return (
        <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" className={className}>
          <defs>
            <radialGradient id={grad("glass")} cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#F0F9FF" />
              <stop offset="65%" stopColor="#BAE6FD" />
              <stop offset="100%" stopColor="#38BDF8" />
            </radialGradient>
          </defs>
          <circle cx="20" cy="17.5" r="12" fill={`url(#${grad("glass")})`} stroke="#FFFFFF" strokeWidth="1.8" />
          <path d="M13.5 23.5L20 13.5L26.5 23.5H13.5Z" fill="#15803D" />
          <circle cx="15" cy="12.5" r="1.3" fill="#FFFFFF" />
          <circle cx="25" cy="14.5" r="1.3" fill="#FFFFFF" />
          <rect x="10.5" y="28" width="19" height="6" rx="2.2" fill="#B45309" stroke="#FDE68A" strokeWidth="1.3" />
        </svg>
      );

    case "violent_night":
      // 3D Santa Candy-Cane Sledgehammer
      return (
        <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" className={className}>
          <path d="M19 14V35" stroke="#92400E" strokeWidth="4" strokeLinecap="round" />
          <rect x="8.5" y="6.5" width="21" height="9.5" rx="2.5" fill="#CBD5E1" stroke="#475569" strokeWidth="1.5" />
          <path d="M13 6.5V16M25 6.5V16" stroke="#DC2626" strokeWidth="3" />
        </svg>
      );

    case "single_bells":
      // 3D Golden Christmas Bell
      return (
        <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" className={className}>
          <defs>
            <linearGradient id={grad("gold")} x1="10" y1="8" x2="30" y2="30" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="100%" stopColor="#D97706" />
            </linearGradient>
          </defs>
          <path d="M11 26C11 17 14 10.5 20 10.5C26 10.5 29 17 29 26L32 29H8L11 26Z" fill={`url(#${grad("gold")})`} stroke="#92400E" strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="20" cy="31" r="2.8" fill="#B45309" />
          <circle cx="20" cy="9" r="2.8" fill="#EF4444" stroke="#991B1B" strokeWidth="1" />
        </svg>
      );

    case "red_one":
      // 3D Crimson & Gold North Pole Tactical Sleigh Shield
      return (
        <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" className={className}>
          <defs>
            <linearGradient id={grad("red")} x1="8" y1="4" x2="32" y2="36" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F87171" />
              <stop offset="50%" stopColor="#DC2626" />
              <stop offset="100%" stopColor="#7F1D1D" />
            </linearGradient>
          </defs>
          <path
            d="M20 4L32 9.5V20C32 28 26.5 33.8 20 36.5C13.5 33.8 8 28 8 20V9.5L20 4Z"
            fill={`url(#${grad("red")})`}
            stroke="#FBBF24"
            strokeWidth="1.8"
          />
          <path
            d="M20 12L22 17H27.2L23 20.1L24.6 25.2L20 22.1L15.4 25.2L17 20.1L12.8 17H18L20 12Z"
            fill="#FDE047"
            stroke="#92400E"
            strokeWidth="0.9"
          />
        </svg>
      );

    case "night_before":
      // 3D Golden Party Crown
      return (
        <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" className={className}>
          <path d="M6 29L8.5 12L16 19.5L20 9L24 19.5L31.5 12L34 29H6Z" fill="#FBBF24" stroke="#92400E" strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="20" cy="22.5" r="2.6" fill="#EF4444" />
        </svg>
      );

    case "bad_santa":
      // 3D Crooked Velvet Santa Hat
      return (
        <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" className={className}>
          <path d="M8 25C10.5 13.5 19.5 7 30 8.5C26.5 13.5 25 19.5 26.5 25H8Z" fill="#DC2626" stroke="#991B1B" strokeWidth="1.5" strokeLinejoin="round" />
          <rect x="6.5" y="23.5" width="21.5" height="6.5" rx="3.25" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.2" />
          <circle cx="31.5" cy="11" r="3.6" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.2" />
        </svg>
      );

    case "muppets":
      // 3D Scrooge Top Hat with Holly
      return (
        <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" className={className}>
          <rect x="11" y="7" width="18" height="18" rx="2.5" fill="#1E293B" stroke="#94A3B8" strokeWidth="1.5" />
          <rect x="11" y="20" width="18" height="4" fill="#DC2626" />
          <rect x="6" y="25" width="28" height="4.5" rx="2.25" fill="#0F172A" stroke="#94A3B8" strokeWidth="1.3" />
          <circle cx="25.5" cy="22" r="2.5" fill="#22C55E" />
        </svg>
      );

    default:
      return (
        <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" className={className}>
          <circle cx="20" cy="22" r="12" fill="#DC2626" stroke="#FBBF24" strokeWidth="1.8" />
          <rect x="16.5" y="6" width="7" height="4" rx="1.2" fill="#FBBF24" />
          <path
            d="M20 14L22.1 19L27.5 19.5L23.4 23L24.7 28.2L20 25.4L15.3 28.2L16.6 23L12.5 19.5L17.9 19L20 14Z"
            fill="#FDE047"
          />
        </svg>
      );
  }
}
