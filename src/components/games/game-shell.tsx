"use client";

import { ChartNoAxesColumn, History, Volume2, VolumeX } from "lucide-react";
import { isValidElement, useState, type ReactNode } from "react";
import { pts, timeAgo } from "@/lib/format";
import type { GameState } from "@/lib/types";
import { Art } from "../art";
import { useLoyo } from "../loyo-store";
import { Card, Coin } from "../ui/primitives";

export function playsLabel(g: GameState) {
  if (g.freeLeftToday > 0) return `${g.freeLeftToday} grátis hoje`;
  if (g.extraSpins > 0) return `${g.extraSpins} giro(s) extra`;
  return g.dailyFree > 0 ? "Grátis de hoje usada" : "Sem jogada grátis";
}
export function costLabel(g: GameState) {
  return g.nextCost === 0 ? "Grátis" : `${pts(g.nextCost)} pts`;
}

/** Ícone de um prêmio: símbolo do banco, ou moeda (pontos) / lua (sem prêmio). */
function prizeArt(symbol: string | null | undefined, prize: string) {
  if (symbol) return symbol;
  if (/tente|não foi/i.test(prize)) return "moon";
  return "coins";
}

export function OddsTable({ odds }: { odds: GameState["odds"] }) {
  const max = Math.max(...odds.map((o) => o.pct), 1);
  return (
    <ul className="space-y-1.5" aria-label="Chances de cada prêmio">
      {odds.map((o, i) => (
        <li key={i} className="flex items-center gap-2 text-[11px]">
          <Art name={prizeArt(o.symbol, o.prize)} size={20} alt="" className="shrink-0" />
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-2">
              <span className="truncate font-medium text-white/90">{o.prize}</span>
              <span className="shrink-0 font-mono text-[10.5px] text-muted">{o.pct.toLocaleString("pt-BR")}%</span>
            </div>
            <div className="mt-0.5 h-1 overflow-hidden rounded-full bg-white/[0.06]">
              <div
                className="h-full rounded-full"
                style={{ width: `${Math.max(4, (o.pct / max) * 100)}%`, background: "linear-gradient(90deg,#6D3FE0,#A78BFA 60%,#F5B83D)" }}
              />
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

function Chip({ children, tone }: { children: ReactNode; tone: "mint" | "gold" | "muted" }) {
  const t = {
    mint: "bg-mint/12 text-mint ring-mint/25",
    gold: "bg-gold/12 text-gold ring-gold/25",
    muted: "bg-white/[0.05] text-muted ring-white/10",
  }[tone];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-semibold whitespace-nowrap ring-1 ring-inset ${t}`}>
      {children}
    </span>
  );
}

/** Moldura comum dos minigames: título, jogadas restantes, custo, histórico, chances e som. */
export function GameShell({
  title,
  icon,
  games,
  children,
  compact,
  showOdds = true,
}: {
  title: string;
  /** chave de arte (ver src/components/art) ou um nó React */
  icon: string | ReactNode;
  games: GameState[];
  children: ReactNode;
  compact?: boolean;
  showOdds?: boolean;
}) {
  const { sound, setSound } = useLoyo();
  const [tab, setTab] = useState<"none" | "history" | "odds">("none");
  const g = games[0];
  const single = games.length === 1;
  const history = games
    .flatMap((x) => x.history.map((h) => ({ ...h, game: x.name })))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 5);
  const freeLeft = games.reduce((a, x) => a + x.freeLeftToday, 0);
  const extra = games.reduce((a, x) => a + x.extraSpins, 0);

  const iconNode = isValidElement(icon) ? icon : typeof icon === "string" ? <Art name={icon} size={compact ? 34 : 42} alt="" /> : icon;
  const tabs = [
    { id: "history" as const, label: `Últimas jogadas (${history.length})`, Icon: History, show: true },
    { id: "odds" as const, label: "Ver chances", Icon: ChartNoAxesColumn, show: showOdds && single },
  ].filter((t) => t.show);

  const body = (
    <>
      <div className="mb-3.5 flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          {!compact && (
            <span className="relative grid size-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-b from-violet/25 to-violet/[0.04] ring-1 ring-violet/25 ring-inset">
              <span className="absolute inset-1 rounded-xl bg-gold/10 blur-md" aria-hidden />
              <span className="relative">{iconNode}</span>
            </span>
          )}
          <div className="min-w-0">
            <p className="font-display text-[16px] leading-tight font-bold tracking-[-0.01em] text-white">{title}</p>
            <div className="mt-1 flex flex-wrap gap-1">
              <Chip tone={freeLeft > 0 ? "mint" : "muted"}>
                {freeLeft > 0 ? `${freeLeft} ${freeLeft === 1 ? "jogada grátis" : "jogadas grátis"} hoje` : "Grátis de hoje usada"}
              </Chip>
              {extra > 0 && <Chip tone="gold">{extra} giro(s) extra</Chip>}
              {single && (
                <Chip tone={g.nextCost ? "gold" : "mint"}>
                  {g.nextCost ? <Coin size={11} /> : null}
                  próxima: {costLabel(g)}
                </Chip>
              )}
            </div>
          </div>
        </div>
        <button
          onClick={() => setSound(!sound)}
          className={`grid size-9 shrink-0 place-items-center rounded-full ring-1 ring-inset transition active:scale-95 ${
            sound ? "bg-violet/20 text-violet-soft ring-violet/30" : "bg-white/[0.05] text-dim ring-white/10 hover:text-white"
          }`}
          aria-label={sound ? "Desligar som" : "Ligar som"}
          aria-pressed={sound}
          title={sound ? "Som ligado" : "Som desligado"}
        >
          {sound ? <Volume2 className="size-4" aria-hidden /> : <VolumeX className="size-4" aria-hidden />}
        </button>
      </div>

      {children}

      <div className="mt-4 flex gap-1 rounded-xl bg-black/25 p-1 ring-1 ring-white/[0.05] ring-inset" role="tablist">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(tab === t.id ? "none" : t.id)}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-[11.5px] font-semibold transition ${
              tab === t.id ? "bg-white/[0.08] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]" : "text-muted hover:text-white"
            }`}
          >
            <t.Icon className="size-3.5" aria-hidden />
            {t.label}
          </button>
        ))}
      </div>
      {tab === "history" && (
        <ul className="mt-2 animate-rise space-y-1.5 rounded-xl bg-card-2 p-2.5 text-[11.5px]">
          {history.length === 0 && <li className="py-1 text-center text-dim">Nenhuma jogada ainda.</li>}
          {history.map((h) => (
            <li key={h.id} className="flex items-center justify-between gap-2">
              <span className="flex min-w-0 items-center gap-2">
                <span className="size-1.5 shrink-0 rounded-full bg-violet-soft" aria-hidden />
                <span className="truncate">
                  {!single && <span className="text-dim">{h.game} · </span>}
                  {h.prize}
                </span>
              </span>
              <span className="shrink-0 font-mono text-[10.5px] text-dim">
                {h.cost ? `−${pts(h.cost)} · ` : ""}
                {timeAgo(h.createdAt)}
              </span>
            </li>
          ))}
        </ul>
      )}
      {tab === "odds" && (
        <div className="mt-2 animate-rise rounded-xl bg-card-2 p-3">
          <OddsTable odds={g.odds} />
        </div>
      )}
    </>
  );
  return compact ? <div>{body}</div> : <Card>{body}</Card>;
}

export function ResultBanner({
  text,
  sub,
  tone,
  symbol,
}: {
  text: string;
  sub?: string;
  tone: "win" | "lose";
  /** chave de arte do prêmio; sem ela usa moeda (vitória) ou lua (derrota) */
  symbol?: string | null;
}) {
  const win = tone === "win";
  return (
    <div
      role="status"
      className={`relative mt-3 flex animate-rise items-center gap-3 overflow-hidden rounded-2xl border p-3 ${
        win ? "border-gold/35 bg-gradient-to-r from-gold/15 via-violet/10 to-transparent" : "border-line bg-card-2"
      }`}
    >
      {win && <span className="pointer-events-none absolute -top-10 -left-6 size-28 rounded-full bg-gold/25 blur-2xl" aria-hidden />}
      <span className={`relative grid size-12 shrink-0 place-items-center ${win ? "animate-pop" : "opacity-80"}`}>
        <Art name={symbol ?? (win ? "coins" : "moon")} size={44} alt="" />
      </span>
      <div className="relative min-w-0">
        <p className={`font-display text-[17px] leading-tight font-bold tracking-[-0.01em] ${win ? "text-gold-soft" : "text-white/80"}`}>{text}</p>
        {sub && <p className="mt-0.5 text-[11.5px] text-muted">{sub}</p>}
      </div>
    </div>
  );
}
