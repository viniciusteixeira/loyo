"use client";

import { Sparkles } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { confetti, sfx, vibrate } from "@/lib/feedback";
import { pts } from "@/lib/format";
import type { GameState, PlayResult } from "@/lib/types";
import { Art } from "../art";
import { useLoyo } from "../loyo-store";
import { Button, ErrorCard, SkeletonCard } from "../ui/primitives";
import { GameShell, ResultBanner, costLabel } from "./game-shell";
import { useGame } from "./use-game";

const REVEAL_AT = 0.6;

/** Picote nas laterais do bilhete (máscara CSS). */
const PERFORATION = {
  maskImage:
    "radial-gradient(circle at left center, transparent 4px, #000 4.6px), radial-gradient(circle at right center, transparent 4px, #000 4.6px)",
  maskSize: "51% 14px",
  maskPosition: "left top, right top",
  maskRepeat: "repeat-y",
  WebkitMaskImage:
    "radial-gradient(circle at left center, transparent 4px, #000 4.6px), radial-gradient(circle at right center, transparent 4px, #000 4.6px)",
  WebkitMaskSize: "51% 14px",
  WebkitMaskPosition: "left top, right top",
  WebkitMaskRepeat: "repeat-y",
} as const;

function star(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 - Math.PI / 2;
    const rr = i % 2 ? r * 0.38 : r;
    ctx.lineTo(cx + rr * Math.cos(a), cy + rr * Math.sin(a));
  }
  ctx.closePath();
  ctx.fill();
}

function paintCover(canvas: HTMLCanvasElement) {
  const dpr = window.devicePixelRatio || 1;
  const { width, height } = canvas.getBoundingClientRect();
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  const ctx = canvas.getContext("2d")!;
  ctx.scale(dpr, dpr);
  // folha prateada
  const g = ctx.createLinearGradient(0, 0, width, height);
  g.addColorStop(0, "#8E939F");
  g.addColorStop(0.28, "#E9ECF1");
  g.addColorStop(0.5, "#A4A9B4");
  g.addColorStop(0.72, "#F4F5F8");
  g.addColorStop(1, "#9096A3");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height);
  // faixas holográficas diagonais
  ctx.globalAlpha = 0.12;
  ctx.fillStyle = "#ffffff";
  for (let x = -height; x < width; x += 22) {
    ctx.beginPath();
    ctx.moveTo(x, height);
    ctx.lineTo(x + height, 0);
    ctx.lineTo(x + height + 8, 0);
    ctx.lineTo(x + 8, height);
    ctx.fill();
  }
  // granulado
  ctx.globalAlpha = 0.16;
  for (let i = 0; i < 520; i++) {
    ctx.fillStyle = i % 2 ? "#ffffff" : "#4B5060";
    ctx.fillRect(Math.random() * width, Math.random() * height, 1.4, 1.4);
  }
  // marca d'água de estrelas
  ctx.globalAlpha = 0.14;
  ctx.fillStyle = "#5B2FD0";
  for (let y = 18; y < height; y += 38)
    for (let x = (y / 38) % 2 ? 22 : 44; x < width; x += 44) star(ctx, x, y, 6);
  // selo central
  ctx.globalAlpha = 1;
  const cx = width / 2;
  const cy = height / 2;
  ctx.fillStyle = "rgba(43,30,90,0.82)";
  ctx.beginPath();
  ctx.roundRect(cx - 78, cy - 17, 156, 34, 17);
  ctx.fill();
  ctx.fillStyle = "#FFD978";
  star(ctx, cx - 58, cy, 7);
  star(ctx, cx + 58, cy, 7);
  const family = getComputedStyle(document.body).fontFamily || "sans-serif";
  ctx.font = `800 13px ${family}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#FFFFFF";
  ctx.fillText("RASPE AQUI", cx, cy + 0.5);
  ctx.globalCompositeOperation = "destination-out";
}

export function ScratchGame({ initial }: { initial?: GameState }) {
  const { game, loadError, reload, playing, error, play, commit, canAfford } = useGame("scratch", initial);
  const { sound } = useLoyo();
  const [card, setCard] = useState<PlayResult | null>(null);
  const [revealed, setRevealed] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const last = useRef<{ x: number; y: number } | null>(null);
  const moves = useRef(0);

  useEffect(() => {
    if (card && !revealed && canvasRef.current) paintCover(canvasRef.current);
  }, [card, revealed]);

  const reveal = useCallback(() => {
    if (!card || revealed) return;
    setRevealed(true);
    commit(card); // saldo só atualiza quando o prêmio é revelado
    if (card.points > 0) {
      sfx.win(sound);
      vibrate([40, 50, 80]);
      void confetti(["#F5B83D", "#FFD978", "#8B5CF6", "#FFFFFF"]);
    } else {
      sfx.lose(sound);
      vibrate(80);
    }
  }, [card, revealed, commit, sound]);

  if (loadError) return <ErrorCard message={loadError} onRetry={reload} />;
  if (!game) return <SkeletonCard />;

  async function buy() {
    setRevealed(false);
    const r = await play(); // cartão já vem decidido do servidor
    if (r) setCard(r);
  }

  function scratchAt(e: React.PointerEvent<HTMLCanvasElement>) {
    const c = canvasRef.current;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const p = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    const ctx = c.getContext("2d")!;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 34;
    ctx.beginPath();
    ctx.moveTo(last.current?.x ?? p.x, last.current?.y ?? p.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    last.current = p;
    if (++moves.current % 6 === 0) {
      sfx.tick(sound);
      checkCleared();
    }
  }

  function checkCleared() {
    const c = canvasRef.current;
    if (!c) return;
    const data = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
    let clear = 0;
    let total = 0;
    for (let i = 3; i < data.length; i += 4 * 16) {
      total++;
      if (data[i] === 0) clear++;
    }
    if (clear / total >= REVEAL_AT) reveal();
  }

  const grid: (string | null)[] = card?.grid ?? Array(6).fill(null);
  const winSymbol = card && card.kind !== "none" ? card.symbol : null;
  const serial = card ? card.playId.replace(/[^a-z0-9]/gi, "").slice(-8).toUpperCase() : "--------";

  return (
    <GameShell title="Raspadinha" icon="scratch-ticket" games={[game]}>
      <p className="mb-3 text-[11.5px] text-muted">3 símbolos iguais = prêmio. Raspe com o dedo ou o mouse.</p>

      {/* bilhete */}
      <div className="relative mx-auto w-full max-w-[320px]">
        <div className="absolute inset-4 rounded-3xl bg-violet/30 blur-2xl" aria-hidden />
        <div
          className="relative rounded-[18px] p-[2px] shadow-[0_18px_40px_-12px_rgba(0,0,0,0.7)]"
          style={{ background: "linear-gradient(135deg,#FFF1B8 0%,#F5B83D 25%,#9A5C0A 50%,#FFD978 75%,#B8730F 100%)", ...PERFORATION }}
        >
          <div
            className="relative overflow-hidden rounded-[16px] px-4 pt-3 pb-3"
            style={{ background: "radial-gradient(120% 80% at 50% 0%, #4B2AA8 0%, #2A1766 45%, #160E36 100%)" }}
          >
            {/* raios decorativos */}
            <div
              className="pointer-events-none absolute -top-24 left-1/2 size-64 -translate-x-1/2 opacity-25"
              style={{ background: "repeating-conic-gradient(from 0deg, rgba(255,217,120,0.35) 0deg 6deg, transparent 6deg 18deg)", borderRadius: "50%" }}
              aria-hidden
            />
            <div className="relative text-center">
              <p className="text-[9px] font-bold tracking-[0.32em] text-gold-soft/80">BILHETE PREMIADO</p>
              <p
                className="font-display text-[19px] leading-tight font-extrabold tracking-[0.06em]"
                style={{ background: "linear-gradient(180deg,#FFF6D6 0%,#FFD978 45%,#E7A12A 100%)", WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}
              >
                LOYO RASPADINHA
              </p>
            </div>

            <div className="relative mt-3 rounded-xl bg-black/30 p-2 ring-1 ring-gold/30 ring-inset">
              <div className="grid grid-cols-3 gap-2" aria-live="polite">
                {grid.map((s, i) => {
                  const win = revealed && !!winSymbol && s === winSymbol;
                  return (
                    <div
                      key={i}
                      className={`relative grid aspect-square place-items-center rounded-lg transition duration-500 ${
                        win
                          ? "bg-gradient-to-b from-gold/40 to-gold/10 ring-2 ring-gold shadow-[0_0_18px_rgba(245,184,61,0.65)]"
                          : "bg-gradient-to-b from-white/[0.10] to-white/[0.02] ring-1 ring-white/10"
                      } ${revealed && winSymbol && !win ? "opacity-55" : ""}`}
                    >
                      {win && <span className="absolute inset-2 rounded-full bg-gold/40 blur-lg animate-glow" aria-hidden />}
                      {card && s ? <Art name={s} size={46} className={`relative ${win ? "animate-pop" : ""}`} /> : null}
                    </div>
                  );
                })}
              </div>
              {card && !revealed && (
                <canvas
                  ref={canvasRef}
                  className="absolute inset-0 size-full cursor-crosshair touch-none rounded-xl"
                  onPointerDown={(e) => {
                    drawing.current = true;
                    last.current = null;
                    (e.target as HTMLCanvasElement).setPointerCapture(e.pointerId);
                    scratchAt(e);
                  }}
                  onPointerMove={(e) => drawing.current && scratchAt(e)}
                  onPointerUp={() => {
                    drawing.current = false;
                    last.current = null;
                    checkCleared();
                  }}
                  aria-label="Camada prateada da raspadinha"
                />
              )}
              {!card && (
                <div className="absolute inset-0 grid place-items-center rounded-xl bg-[#160E36]/80 backdrop-blur-[2px]">
                  <div className="flex flex-col items-center gap-1">
                    <Art name="scratch-ticket" size={64} alt="" className="animate-float" />
                    <p className="text-[11px] font-semibold text-gold-soft">Pegue um cartão para raspar</p>
                  </div>
                </div>
              )}
            </div>

            {/* canhoto */}
            <div className="relative mt-3 border-t border-dashed border-gold/35 pt-2">
              <div className="flex items-center justify-between font-mono text-[9.5px] tracking-wider text-white/50">
                <span>Nº {serial}</span>
                <span className="text-gold-soft/80">ATÉ 500 PTS</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-5 flex gap-2">
        {card && !revealed ? (
          <Button variant="ghost" className="min-h-12 w-full rounded-2xl text-[15px]" onClick={reveal}>
            <Sparkles className="size-4" aria-hidden /> Revelar tudo
          </Button>
        ) : (
          <Button
            variant="gold"
            className="min-h-12 w-full rounded-2xl text-[15px] font-bold"
            onClick={buy}
            loading={playing && !card}
            disabled={!canAfford || (playing && !!card && !revealed)}
          >
            {canAfford ? `${card ? "Novo cartão" : "Pegar cartão"} · ${costLabel(game)}` : `Saldo insuficiente (${pts(game.nextCost)} pts)`}
          </Button>
        )}
      </div>
      {error && <p className="mt-2 text-center text-xs text-rose">{error}</p>}
      {card &&
        revealed &&
        (card.points > 0 ? (
          <ResultBanner
            tone="win"
            symbol={card.symbol}
            text={`3 iguais · +${pts(card.points)} pts`}
            sub={card.multiplied ? "Multiplicador 2x aplicado" : "Já está no seu saldo"}
          />
        ) : (
          <ResultBanner tone="lose" symbol="moon" text="Não foi dessa vez" sub="Amanhã tem cartão grátis de novo" />
        ))}
    </GameShell>
  );
}
