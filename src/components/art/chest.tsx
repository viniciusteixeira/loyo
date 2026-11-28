import { useId } from "react";

export type Rarity = "common" | "rare" | "legendary";

const PALETTE: Record<Rarity, { body: [string, string, string]; band: [string, string, string]; lock: [string, string]; gem: string; glow: string }> = {
  common: { body: ["#B07A45", "#8A5A2E", "#5A3818"], band: ["#F1F3F7", "#A9AEBB", "#5B606C"], lock: ["#E3E6EC", "#7B8090"], gem: "#9CA3AF", glow: "#E5E7EB" },
  rare: { body: ["#A78BFA", "#6D3FE0", "#2E1065"], band: ["#FFFFFF", "#C7CBD4", "#6B7080"], lock: ["#F4F5F8", "#8E93A3"], gem: "#22D3EE", glow: "#A78BFA" },
  legendary: { body: ["#3A2A6E", "#1F1547", "#0E0924"], band: ["#FFF3C9", "#F5B83D", "#9A5C0A"], lock: ["#FFE7A3", "#C47F14"], gem: "#FB7185", glow: "#F5B83D" },
};

/** Baú do tesouro desenhado em SVG. `open` levanta a tampa (a animação fica no CSS). */
export function Chest({ rarity, open = false, size = 96, className = "" }: { rarity: Rarity; open?: boolean; size?: number; className?: string }) {
  const p = PALETTE[rarity];
  const id = useId().replace(/:/g, "");
  const g = (n: string) => `${n}-${id}`;
  return (
    <svg viewBox="0 0 120 112" width={size} height={size * (112 / 120)} className={className} aria-hidden>
      <defs>
        <linearGradient id={g("body")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.body[0]} />
          <stop offset=".45" stopColor={p.body[1]} />
          <stop offset="1" stopColor={p.body[2]} />
        </linearGradient>
        <linearGradient id={g("band")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={p.band[0]} />
          <stop offset=".5" stopColor={p.band[1]} />
          <stop offset="1" stopColor={p.band[2]} />
        </linearGradient>
        <linearGradient id={g("lock")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.lock[0]} />
          <stop offset="1" stopColor={p.lock[1]} />
        </linearGradient>
        <radialGradient id={g("inside")} cx="50%" cy="60%" r="60%">
          <stop offset="0" stopColor="#fff" />
          <stop offset=".35" stopColor={p.glow} />
          <stop offset="1" stopColor={p.body[2]} />
        </radialGradient>
        <radialGradient id={g("sh")} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#000" stopOpacity=".55" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="60" cy="104" rx="50" ry="7" fill={`url(#${g("sh")})`} />

      {/* corpo */}
      <rect x="14" y="54" width="92" height="46" rx="6" fill={`url(#${g("body")})`} />
      <path d="M18 70 H102 M18 85 H102" stroke="#000" strokeOpacity=".22" strokeWidth="1.5" />
      <rect x="14" y="54" width="92" height="5" fill="#000" opacity=".25" />
      {open && <ellipse cx="60" cy="57" rx="42" ry="7" fill={`url(#${g("inside")})`} />}
      <rect x="24" y="54" width="9" height="46" fill={`url(#${g("band")})`} />
      <rect x="87" y="54" width="9" height="46" fill={`url(#${g("band")})`} />
      <rect x="12" y="94" width="96" height="8" rx="3" fill={`url(#${g("band")})`} />
      {[28.5, 91.5].map((x) => (
        <g key={x}>
          <circle cx={x} cy="64" r="1.6" fill={p.band[2]} />
          <circle cx={x} cy="90" r="1.6" fill={p.band[2]} />
        </g>
      ))}

      {/* fechadura */}
      <g opacity={open ? 0.9 : 1}>
        <rect x="50" y="52" width="20" height="22" rx="5" fill={`url(#${g("lock")})`} stroke="#000" strokeOpacity=".25" />
        <circle cx="60" cy="61" r="3.2" fill="#14101F" />
        <path d="M58.6 62 L57.8 68 H62.2 L61.4 62 Z" fill="#14101F" />
        <circle cx="56" cy="56" r="1.5" fill="#fff" opacity=".7" />
      </g>

      {/* tampa */}
      <g className={open ? "animate-lid" : ""}>
        <path d="M10 56 V38 C10 20 30 10 60 10 C90 10 110 20 110 38 V56 Z" fill={`url(#${g("body")})`} />
        <path d="M18 30 C26 18 42 14 60 14" stroke="#fff" strokeOpacity=".35" strokeWidth="3" strokeLinecap="round" fill="none" />
        <path d="M24 56 V22 C26 20 30 18 33 17 V56 Z" fill={`url(#${g("band")})`} />
        <path d="M87 17 C90 18 94 20 96 22 V56 H87 Z" fill={`url(#${g("band")})`} />
        <rect x="8" y="48" width="104" height="9" rx="3" fill={`url(#${g("band")})`} />
        <path d="M54 48 V40 C54 36 66 36 66 40 V48" fill={`url(#${g("lock")})`} stroke="#000" strokeOpacity=".25" />
        <circle cx="60" cy="27" r="5" fill={p.gem} stroke={p.band[1]} strokeWidth="2" />
        <circle cx="58.5" cy="25.5" r="1.5" fill="#fff" opacity=".85" />
      </g>
    </svg>
  );
}
