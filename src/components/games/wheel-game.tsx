"use client";

import { useEffect, useId, useRef, useState } from "react";
import { confetti, sfx, vibrate } from "@/lib/feedback";
import { pts } from "@/lib/format";
import type { GameState, PlayResult } from "@/lib/types";
import { useLoyo } from "../loyo-store";
import { Button, ErrorCard, SkeletonCard } from "../ui/primitives";
import { GameShell, ResultBanner, costLabel } from "./game-shell";
import { useGame } from "./use-game";

/** Fatias alternam violeta / ouro / grafite. */
const SLICE = [
  { key: "v", stops: ["#B79BFF", "#7C4DEB", "#3B1A9E"], text: "#FFFFFF", sub: "rgba(255,255,255,0.7)" },
  { key: "g", stops: ["#FFF1B8", "#F5B83D", "#B8730F"], text: "#2A1A00", sub: "rgba(42,26,0,0.65)" },
  { key: "k", stops: ["#4A4A62", "#2A2A3A", "#14141C"], text: "#F4F4F8", sub: "rgba(244,244,248,0.6)" },
];
const SPIN_MS = 4200;
const R_SLICE = 128;
const BULBS = 24;

function slicePath(i: number, n: number, r: number) {
  const a0 = (i / n) * 2 * Math.PI - Math.PI / 2;
  const a1 = ((i + 1) / n) * 2 * Math.PI - Math.PI / 2;
  const [x0, y0, x1, y1] = [r * Math.cos(a0), r * Math.sin(a0), r * Math.cos(a1), r * Math.sin(a1)];
  return `M0 0 L${x0} ${y0} A${r} ${r} 0 0 1 ${x1} ${y1} Z`;
}

function Pointer({ id }: { id: string }) {
  return (
    <svg width="44" height="54" viewBox="0 0 44 54" className="drop-shadow-[0_4px_6px_rgba(0,0,0,0.6)]" aria-hidden>
      <defs>
        <linearGradient id={`${id}-pg`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#9A5C0A" />
          <stop offset=".35" stopColor="#FFE7A3" />
          <stop offset=".55" stopColor="#F5B83D" />
          <stop offset="1" stopColor="#7A4405" />
        </linearGradient>
        <radialGradient id={`${id}-gem`} cx="40%" cy="35%" r="65%">
          <stop offset="0" stopColor="#F3EEFF" />
          <stop offset=".4" stopColor="#A78BFA" />
          <stop offset="1" stopColor="#4C1D95" />
        </radialGradient>
      </defs>
      <path d="M22 52 L6 18 A17 17 0 1 1 38 18 Z" fill={`url(#${id}-pg)`} stroke="#3A2200" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M22 46 L10 18 A13 13 0 0 1 22 5" fill="none" stroke="#FFF6D6" strokeOpacity=".55" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="22" cy="17" r="7" fill={`url(#${id}-gem)`} stroke="#3A2200" strokeOpacity=".5" />
      <circle cx="19.5" cy="14.5" r="2" fill="#fff" opacity=".85" />
    </svg>
  );
}

export function WheelGame({ initial, compact }: { initial?: GameState; compact?: boolean }) {
  const { game, loadError, reload, playing, error, play, commit, canAfford } = useGame("wheel", initial);
  const { sound } = useLoyo();
  const uid = useId().replace(/:/g, "");
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState<PlayResult | null>(null);
  const pending = useRef<PlayResult | null>(null);
  const ticker = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (ticker.current) clearTimeout(ticker.current);
    },
    [],
  );

  if (loadError) return <ErrorCard message={loadError} onRetry={reload} />;
  if (!game) return <SkeletonCard />;

  const slices = game.odds;
  const n = slices.length;
  const seg = 360 / n;
  const id = (s: string) => `${uid}-${s}`;

  async function spin() {
    setResult(null);
    const r = await play(); // sorteio no servidor ANTES da animação
    if (!r || r.sliceIndex === undefined) return;
    pending.current = r;
    const center = r.sliceIndex * seg + seg / 2;
    const jitter = (Math.random() - 0.5) * seg * 0.6;
    const current = rotation % 360;
    const target = rotation + 360 * 6 + (360 - center - current) + jitter;
    setSpinning(true);
    setRotation(target);
    vibrate(20);
    if (sound) {
      let delay = 60;
      const tick = () => {
        sfx.tick(true);
        delay *= 1.12;
        if (delay < 600) ticker.current = setTimeout(tick, delay);
      };
      tick();
    }
  }

  function onEnd() {
    const r = pending.current;
    if (!r || !spinning) return;
    setSpinning(false);
    pending.current = null;
    setResult(r);
    commit(r);
    if (r.points > 0) {
      sfx.win(sound);
      vibrate([40, 50, 80]);
      void confetti();
    } else {
      sfx.lose(sound);
      vibrate(80);
    }
  }

  const winIndex = !spinning && result?.sliceIndex !== undefined ? result.sliceIndex : null;

  return (
    <GameShell title="Roleta da sorte" icon="spin" games={[game]} compact={compact}>
      <div className={`relative mx-auto aspect-square w-full ${compact ? "max-w-[250px]" : "max-w-[300px]"} ${spinning ? "spinning" : ""}`}>
        {/* halo */}
        <div className="absolute inset-[6%] rounded-full bg-violet/35 blur-2xl" aria-hidden />
        <div className="absolute inset-[18%] rounded-full bg-gold/20 blur-2xl" aria-hidden />

        {/* ponteiro */}
        <div className="absolute top-[-14px] left-1/2 z-10 -translate-x-1/2">
          <Pointer id={uid} />
        </div>

        <svg viewBox="-160 -160 320 320" className="relative size-full drop-shadow-[0_14px_28px_rgba(0,0,0,0.55)]" role="img" aria-label={`Roleta com ${n} fatias`}>
          <defs>
            <linearGradient id={id("rim")} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#FFF3C9" />
              <stop offset=".22" stopColor="#F5B83D" />
              <stop offset=".5" stopColor="#8A5208" />
              <stop offset=".72" stopColor="#FFD978" />
              <stop offset="1" stopColor="#9A5C0A" />
            </linearGradient>
            <linearGradient id={id("rim2")} x1="1" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#FFE7A3" />
              <stop offset=".5" stopColor="#7A4405" />
              <stop offset="1" stopColor="#F5B83D" />
            </linearGradient>
            {SLICE.map((s) => (
              <radialGradient key={s.key} id={id(`s${s.key}`)} cx="0" cy="0" r={R_SLICE} gradientUnits="userSpaceOnUse">
                <stop offset="0" stopColor={s.stops[2]} />
                <stop offset=".55" stopColor={s.stops[1]} />
                <stop offset="1" stopColor={s.stops[0]} />
              </radialGradient>
            ))}
            <radialGradient id={id("bulb")} cx="40%" cy="35%" r="65%">
              <stop offset="0" stopColor="#FFFFFF" />
              <stop offset=".45" stopColor="#FFF1B8" />
              <stop offset="1" stopColor="#F5B83D" />
            </radialGradient>
            <radialGradient id={id("hub")} cx="40%" cy="35%" r="70%">
              <stop offset="0" stopColor="#2E2650" />
              <stop offset="1" stopColor="#0E0B1C" />
            </radialGradient>
            <radialGradient id={id("sheen")} cx="35%" cy="25%" r="75%">
              <stop offset="0" stopColor="#fff" stopOpacity=".22" />
              <stop offset=".5" stopColor="#fff" stopOpacity="0" />
            </radialGradient>
            <filter id={id("glow")} x="-100%" y="-100%" width="300%" height="300%">
              <feGaussianBlur stdDeviation="2.4" />
            </filter>
          </defs>

          {/* aro metálico */}
          <circle r="158" fill={`url(#${id("rim")})`} />
          <circle r="150" fill="#1A0F02" opacity=".55" />
          <circle r="146" fill={`url(#${id("rim2")})`} />
          <circle r="134" fill="#0B0B10" />

          {/* lâmpadas */}
          {Array.from({ length: BULBS }).map((_, i) => {
            const a = (i / BULBS) * 2 * Math.PI - Math.PI / 2;
            const [x, y] = [152 * Math.cos(a), 152 * Math.sin(a)];
            return (
              <g key={i} className={i % 2 ? "bulb-b" : "bulb-a"}>
                <circle cx={x} cy={y} r="6" fill="#FFE7A3" filter={`url(#${id("glow")})`} />
                <circle cx={x} cy={y} r="3.6" fill={`url(#${id("bulb")})`} stroke="#7A4405" strokeWidth=".8" />
              </g>
            );
          })}

          {/* disco giratório */}
          <g
            style={{
              transform: `rotate(${rotation}deg)`,
              transition: spinning ? `transform ${SPIN_MS}ms cubic-bezier(0.12, 0.72, 0.1, 1)` : "none",
            }}
            onTransitionEnd={onEnd}
          >
            {slices.map((s, i) => {
              const c = SLICE[i % 3];
              const mid = i * seg + seg / 2;
              const none = s.prize === "Tente amanhã" || !/\d/.test(s.prize);
              const num = s.prize.replace(/\s*pts$/i, "");
              return (
                <g key={i}>
                  <path d={slicePath(i, n, R_SLICE)} fill={`url(#${id(`s${c.key}`)})`} stroke="#0B0B10" strokeOpacity=".55" strokeWidth="1.5" />
                  {winIndex === i && <path d={slicePath(i, n, R_SLICE)} fill="none" stroke="#FFF1B8" strokeWidth="4" strokeLinejoin="round" className="animate-glow" />}
                  <g transform={`rotate(${mid}) translate(0 -88)`}>
                    {none ? (
                      <>
                        <image href="/illustrations/moon.svg" x="-17" y="-22" width="34" height="34" />
                        <text y="20" fill={c.sub} textAnchor="middle" style={{ font: "700 8.5px var(--font-space), sans-serif", letterSpacing: "0.04em" }}>
                          AMANHÃ
                        </text>
                      </>
                    ) : (
                      <>
                        <text
                          y="-2"
                          fill={c.text}
                          textAnchor="middle"
                          dominantBaseline="middle"
                          style={{ font: `700 ${num.length > 2 ? 21 : 23}px var(--font-space), sans-serif`, letterSpacing: "-0.02em" }}
                        >
                          {num}
                        </text>
                        <text y="16" fill={c.sub} textAnchor="middle" style={{ font: "700 9px var(--font-space), sans-serif", letterSpacing: "0.08em" }}>
                          PTS
                        </text>
                      </>
                    )}
                  </g>
                </g>
              );
            })}
            {/* pinos entre fatias */}
            {Array.from({ length: n }).map((_, i) => {
              const a = ((i * seg) * Math.PI) / 180 - Math.PI / 2;
              return <circle key={i} cx={130 * Math.cos(a)} cy={130 * Math.sin(a)} r="3.2" fill={`url(#${id("rim")})`} stroke="#3A2200" strokeWidth=".6" />;
            })}
          </g>

          {/* brilho fixo por cima */}
          <circle r={R_SLICE} fill={`url(#${id("sheen")})`} pointerEvents="none" />
          <circle r={R_SLICE} fill="none" stroke="#000" strokeOpacity=".35" strokeWidth="3" />

          {/* cubo central */}
          <circle r="34" fill={`url(#${id("rim")})`} />
          <circle r="28" fill={`url(#${id("hub")})`} stroke="#3A2200" strokeWidth="1" />
          <image href="/mark.svg" x="-17" y="-17" width="34" height="34" />
          <ellipse cx="-8" cy="-14" rx="12" ry="5" fill="#fff" opacity=".12" />
        </svg>
      </div>

      <Button
        variant="gold"
        className="mt-5 min-h-12 w-full rounded-2xl text-[15px] font-bold tracking-[-0.01em]"
        onClick={spin}
        loading={playing && !spinning}
        disabled={spinning || playing || !canAfford}
      >
        {spinning ? "Girando…" : canAfford ? `Girar · ${costLabel(game)}` : `Saldo insuficiente (${pts(game.nextCost)} pts)`}
      </Button>
      {error && <p className="mt-2 text-center text-xs text-rose">{error}</p>}
      {result &&
        (result.points > 0 ? (
          <ResultBanner
            tone="win"
            symbol="coins"
            text={`Você ganhou +${pts(result.points)} pts`}
            sub={result.multiplied ? "Multiplicador 2x aplicado" : "Já está no seu saldo"}
          />
        ) : (
          <ResultBanner tone="lose" symbol="moon" text="Tente amanhã" sub="Não foi dessa vez. Amanhã tem giro grátis de novo." />
        ))}
    </GameShell>
  );
}
