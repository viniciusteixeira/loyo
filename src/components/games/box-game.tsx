"use client";

import { ChevronDown, Lock, Sparkles, Zap } from "lucide-react";
import { useEffect, useState } from "react";
import { confetti, sfx, vibrate } from "@/lib/feedback";
import { pts } from "@/lib/format";
import type { GameInfo, GameState, PlayResult } from "@/lib/types";
import { Art } from "../art";
import { Chest, type Rarity } from "../art/chest";
import { useLoyo } from "../loyo-store";
import { Button, ErrorCard, SkeletonCard } from "../ui/primitives";
import { GameShell, OddsTable, ResultBanner, costLabel } from "./game-shell";
import { useGame } from "./use-game";

type Tone = {
  rarity: Rarity;
  label: string;
  text: string;
  ring: string;
  stage: string;
  halo: string;
  glow: string;
  confetti?: string[];
};

const RARITY: Record<string, Tone> = {
  box_common: {
    rarity: "common",
    label: "Comum",
    text: "text-zinc-300",
    ring: "ring-white/10",
    stage: "from-zinc-500/25 via-zinc-700/10 to-transparent",
    halo: "rgba(229,231,235,0.45)",
    glow: "drop-shadow-[0_0_14px_rgba(229,231,235,0.85)]",
  },
  box_rare: {
    rarity: "rare",
    label: "Rara",
    text: "text-violet-soft",
    ring: "ring-violet/40",
    stage: "from-violet/35 via-violet/10 to-transparent",
    halo: "rgba(139,92,246,0.6)",
    glow: "drop-shadow-[0_0_16px_rgba(167,139,250,0.95)]",
    confetti: ["#8B5CF6", "#A78BFA", "#FFFFFF"],
  },
  box_legendary: {
    rarity: "legendary",
    label: "Lendária",
    text: "text-gold",
    ring: "ring-gold/45",
    stage: "from-gold/35 via-gold/10 to-transparent",
    halo: "rgba(245,184,61,0.65)",
    glow: "drop-shadow-[0_0_18px_rgba(245,184,61,1)]",
    confetti: ["#F5B83D", "#FFF3C4", "#FFFFFF"],
  },
};
const FALLBACK = RARITY.box_common;

type Stage = "idle" | "shake" | "open";

function prizeKey(r: PlayResult) {
  if (r.symbol) return r.symbol;
  if (r.kind === "points") return "coins";
  if (r.kind === "none") return "moon";
  return "gift";
}

function ChestStage({ tone, stage, item }: { tone: Tone; stage: Stage; item: string | null }) {
  return (
    <div className="relative mx-auto grid h-[104px] w-full place-items-end justify-center">
      {/* halo da raridade */}
      <div
        aria-hidden
        className={`pointer-events-none absolute inset-x-1 bottom-2 h-20 rounded-full blur-2xl transition-opacity duration-500 ${stage === "open" ? "animate-glow opacity-100" : "opacity-45"}`}
        style={{ background: `radial-gradient(closest-side, ${tone.halo}, transparent)` }}
      />
      {stage === "open" && item && (
        <div className="animate-item absolute inset-x-0 top-6 z-20 flex justify-center">
          <Art name={item} size={46} alt="" className={tone.glow} />
        </div>
      )}
      <div className={`relative ${stage === "shake" ? "animate-shake" : ""}`}>
        <Chest rarity={tone.rarity} open={stage === "open"} size={88} />
      </div>
    </div>
  );
}

function BoxSlot({
  game,
  onOpened,
  busy,
  setBusy,
}: {
  game: GameState;
  onOpened: (r: PlayResult) => void;
  busy: boolean;
  setBusy: (b: boolean) => void;
}) {
  const { game: g, play, commit, error, canAfford } = useGame(game.id, game);
  const { sound } = useLoyo();
  const [stage, setStage] = useState<Stage>("idle");
  const [requesting, setRequesting] = useState(false);
  const [result, setResult] = useState<PlayResult | null>(null);
  const tone = RARITY[game.id] ?? FALLBACK;
  const cur = g ?? game;
  const free = cur.nextCost === 0;

  async function open() {
    setBusy(true);
    setResult(null);
    setStage("idle");
    setRequesting(true);
    const res = await play(); // sorteado no servidor antes da animação
    setRequesting(false);
    if (!res) return setBusy(false);
    setStage("shake");
    sfx.open(sound);
    vibrate([15, 30, 15, 30, 15]);
    setTimeout(() => {
      setStage("open");
      setResult(res);
      commit(res);
      onOpened(res);
      setBusy(false);
      if (res.kind !== "none") {
        sfx.win(sound);
        vibrate([40, 50, 80]);
        void confetti(tone.confetti);
      }
    }, 1250);
  }

  return (
    <div className={`relative flex flex-col overflow-hidden rounded-2xl bg-card-2 ring-1 ring-inset ${tone.ring}`}>
      <div aria-hidden className={`pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b ${tone.stage}`} />
      <div className="relative flex items-center justify-center gap-1 pt-2">
        {tone.rarity === "legendary" && <Sparkles className="size-3 text-gold" aria-hidden />}
        <p className={`text-[10.5px] font-bold tracking-[0.14em] uppercase ${tone.text}`}>{tone.label}</p>
      </div>
      <div className="relative px-1">
        <ChestStage tone={tone} stage={stage} item={result ? prizeKey(result) : null} />
      </div>
      <div className="relative min-h-[30px] px-1.5 text-center" aria-live="polite">
        {result && (
          <p className={`animate-rise text-[11px] leading-tight font-semibold ${tone.text}`}>
            {result.kind === "points" ? `+${pts(result.points)} pts` : result.prize}
          </p>
        )}
        {!result && error && <p className="text-[10px] leading-tight text-rose">{error}</p>}
      </div>
      <div className="relative p-2 pt-0">
        <Button
          variant={tone.rarity === "legendary" ? "gold" : "primary"}
          className={`w-full !min-h-9 px-1.5 text-[12px] ${free && !busy ? "ring-1 ring-mint/40" : ""}`}
          disabled={busy || !canAfford}
          loading={requesting}
          onClick={open}
          aria-label={`Abrir caixa ${tone.label}: ${costLabel(cur)}`}
        >
          {!canAfford && !requesting && <Lock className="size-3" aria-hidden />}
          {costLabel(cur)}
        </Button>
      </div>
    </div>
  );
}

export function BoxGame({ initial }: { initial?: GameState[] }) {
  const [games, setGames] = useState<GameState[] | undefined>(initial);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [last, setLast] = useState<PlayResult | null>(null);
  const [odds, setOdds] = useState<string | null>(null);

  useEffect(() => {
    if (initial) return;
    fetch("/api/games?ids=box", { cache: "no-store" })
      .then((r) => r.json() as Promise<GameInfo>)
      .then((d) => setGames(d.games))
      .catch(() => setLoadError("Falha ao carregar as caixas"));
  }, [initial]);

  if (loadError) return <ErrorCard message={loadError} />;
  if (!games) return <SkeletonCard />;

  const oddsGame = games.find((g) => g.id === odds) ?? null;

  return (
    <GameShell title="Caixa misteriosa" icon={<Chest rarity="legendary" size={36} />} games={games} showOdds={false}>
      <p className="mb-3 text-[11.5px] leading-snug text-muted">
        Pontos, cupons, frete grátis, giro extra ou multiplicador 2x por 24h. A Comum é grátis 1x por dia.
      </p>
      <div className="grid grid-cols-3 gap-2">
        {games.map((g) => (
          <BoxSlot
            key={g.id}
            game={g}
            busy={busy}
            setBusy={setBusy}
            onOpened={(res) => {
              setLast(res);
              setGames((prev) => prev?.map((x) => (x.id === res.game.id ? res.game : x)));
            }}
          />
        ))}
      </div>

      {last && (
        <ResultBanner
          key={last.playId}
          tone={last.kind === "none" ? "lose" : "win"}
          symbol={prizeKey(last)}
          text={last.kind === "points" ? `Você ganhou +${pts(last.points)} pts` : last.prize}
          sub={
            last.code
              ? `Código: ${last.code}`
              : last.kind === "extra_spin"
                ? "Giro extra guardado. Use na roleta quando quiser"
                : last.kind === "multiplier"
                  ? "Pontos dos jogos valem 2x nas próximas 24h"
                  : last.multiplied
                    ? "Multiplicador 2x aplicado"
                    : last.kind === "none"
                      ? "Tente outra caixa"
                      : "Já está no seu saldo"
          }
        />
      )}
      {last?.multiplied && !last.code && (
        <p className="mt-1.5 flex items-center justify-center gap-1 text-[11px] font-semibold text-gold">
          <Zap className="size-3 fill-current" aria-hidden /> Valor dobrado pelo multiplicador
        </p>
      )}

      {/* chances por caixa */}
      <div className="mt-3 rounded-xl bg-black/20 p-1 ring-1 ring-white/[0.05] ring-inset">
        <div className="flex items-center gap-1">
          <span className="px-1.5 text-[11px] font-semibold text-muted">Ver chances</span>
          {games.map((g) => {
            const t = RARITY[g.id] ?? FALLBACK;
            const on = odds === g.id;
            return (
              <button
                key={g.id}
                onClick={() => setOdds(on ? null : g.id)}
                aria-expanded={on}
                className={`flex flex-1 items-center justify-center gap-0.5 rounded-lg px-1.5 py-1.5 text-[11px] font-semibold transition ${
                  on ? `bg-white/[0.08] ${t.text}` : "text-dim hover:text-white"
                }`}
              >
                {t.label}
                <ChevronDown className={`size-3 transition-transform ${on ? "rotate-180" : ""}`} aria-hidden />
              </button>
            );
          })}
        </div>
        {oddsGame && (
          <div className="animate-rise px-2 pt-2 pb-1.5">
            <OddsTable odds={oddsGame.odds} />
          </div>
        )}
      </div>
    </GameShell>
  );
}
