"use client";

import { Check, ChevronRight, Hourglass } from "lucide-react";
import type { LevelUpPlan as Plan } from "@/lib/advisor-types";
import { brl, pts } from "@/lib/format";
import { Art, TIER_TONE, TierMedal } from "../art";
import { Card, Coin, Pill, QueryFooter } from "../ui/primitives";
import { MissionRow } from "./mission-list";

/** Card da tool level_up_plan: quanto falta, missões que fecham o gap, ganhos rápidos e alertas. */
export function LevelUpPlan({ result: p }: { result: Plan }) {
  const curTone = TIER_TONE[p.current.name] ?? TIER_TONE.Bronze;
  if (!p.next) {
    return (
      <Card>
        <div className="flex items-center gap-3.5">
          <TierMedal tier={p.current.name} size={64} />
          <div>
            <p className="text-[11px] font-medium tracking-wide text-muted uppercase">Seu nível</p>
            <p className={`font-display text-2xl font-bold ${curTone.text}`}>{p.current.name}</p>
          </div>
        </div>
        <p className="mt-3 text-sm text-muted">{p.summary}</p>
        <QueryFooter meta={p.meta} />
      </Card>
    );
  }

  const nextTone = TIER_TONE[p.next.name] ?? TIER_TONE.Ouro;
  const span = p.next.minPoints - p.current.minPoints;
  const nowPct = Math.max(2, Math.min(100, ((p.balance - p.current.minPoints) / span) * 100));
  const planPct = Math.min(100, ((p.projected - p.current.minPoints) / span) * 100);

  return (
    <Card className="relative overflow-hidden">
      <div className={`pointer-events-none absolute -top-16 -right-10 size-52 rounded-full ${nextTone.glow} opacity-[0.12] blur-3xl`} />

      {/* cabeçalho: atual → próximo */}
      <p className="relative text-[11px] font-medium tracking-wide text-muted uppercase">Plano para subir de nível</p>
      <div className="relative mt-2 flex items-center gap-2">
        <div className="flex flex-col items-center">
          <TierMedal tier={p.current.name} size={48} className="opacity-80" />
          <span className="mt-0.5 text-[11px] font-semibold text-white/70">{p.current.name}</span>
        </div>
        <ChevronRight className="mb-4 size-5 text-dim" aria-hidden />
        <div className="flex flex-col items-center">
          <TierMedal tier={p.next.name} size={56} className="animate-float" />
          <span className={`mt-0.5 text-[11px] font-bold ${nextTone.text}`}>{p.next.name}</span>
        </div>
        <div className="ml-auto text-right">
          <p className="font-display text-[30px] leading-none font-bold tracking-[-0.02em] text-gold-grad tabular-nums">{pts(p.gap)}</p>
          <p className="mt-1 text-[11px] text-muted">pts faltando</p>
        </div>
      </div>

      {/* barra atual + projeção com o plano */}
      <div className="relative mt-4 h-3 w-full overflow-hidden rounded-full bg-white/[0.06] shadow-[inset_0_1px_2px_rgba(0,0,0,0.5)]" role="progressbar" aria-valuenow={Math.round(nowPct)} aria-valuemin={0} aria-valuemax={100}>
        <div
          className="absolute inset-y-0 left-0 rounded-full bg-[repeating-linear-gradient(135deg,rgba(167,139,250,0.55)_0_6px,rgba(167,139,250,0.3)_6px_12px)] transition-[width] duration-700"
          style={{ width: `${planPct}%` }}
        />
        <div
          className="absolute inset-y-0 left-0 overflow-hidden rounded-full transition-[width] duration-700"
          style={{ width: `${nowPct}%`, background: "linear-gradient(90deg, #E7A12A 0%, #F5B83D 55%, #FFD978 100%)" }}
        >
          <span className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/40 to-transparent" />
        </div>
      </div>
      <div className="mt-1.5 flex justify-between text-[11px] text-muted">
        <span className="flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-gold" /> Hoje <b className="text-white tabular-nums">{pts(p.balance)}</b>
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-violet-soft/70" /> Com o plano{" "}
          <b className={`tabular-nums ${p.coversGap ? "text-mint" : "text-violet-soft"}`}>{pts(p.projected)}</b>
          <span className="text-dim">/ {pts(p.next.minPoints)}</span>
        </span>
      </div>

      {/* missões do plano */}
      {p.missions.length > 0 && (
        <div className="mt-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-[12px] font-semibold text-white/85">{p.coversGap ? "Complete estas missões" : "Comece por estas missões"}</p>
            <Pill tone={p.coversGap ? "mint" : "violet"}>
              +{pts(p.missionsTotal)} pts{p.coversGap ? " · fecha a diferença" : ""}
            </Pill>
          </div>
          <div className="space-y-2">
            {p.missions.map((m, i) => (
              <div key={m.id} className="relative">
                <span className="absolute top-2 left-2 z-10 grid size-5 place-items-center rounded-full bg-gradient-to-b from-violet-soft to-violet text-[10px] font-bold text-white shadow ring-2 ring-card-2">
                  {i + 1}
                </span>
                <ul>
                  <MissionRow m={m} />
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ganhos rápidos + alternativa em compras */}
      <div className="mt-3 grid grid-cols-2 gap-2">
        {p.quickWins.map((w) => (
          <div key={w.id} className="surface-2 flex items-center gap-2.5 rounded-2xl p-2.5">
            <Art name={w.id === "checkin" ? "flame" : "spin"} size={34} alt="" />
            <div className="min-w-0">
              <p className="text-[10.5px] text-dim">Hoje</p>
              <p className="text-[12px] leading-snug font-semibold">{w.label}</p>
              <p className="mt-0.5 inline-flex items-center gap-1 font-display text-[13px] font-bold text-gold">
                <Coin size={13} />
                {w.upTo ? "até " : ""}+{pts(w.points)}
              </p>
            </div>
          </div>
        ))}
        <div className={`surface-2 flex items-center gap-2.5 rounded-2xl p-2.5 ${p.quickWins.length % 2 === 0 ? "col-span-2" : ""}`}>
          <Art name="bag" size={34} alt="" />
          <div className="min-w-0">
            <p className="text-[10.5px] text-dim">Ou em compras</p>
            <p className="text-[12px] leading-snug font-semibold">
              {p.coversGap || p.purchaseAfterMissionsBRL === 0
                ? `${brl(p.purchaseBRL)} sozinho fecha`
                : `${brl(p.purchaseAfterMissionsBRL)} depois das missões`}
            </p>
            <p className="mt-0.5 text-[10.5px] text-dim">
              {p.current.multiplier.toLocaleString("pt-BR")} pt por R$1 no {p.current.name}
            </p>
          </div>
        </div>
      </div>

      {/* benefícios do próximo nível */}
      {p.next.benefits.length > 0 && (
        <div className="mt-3 rounded-2xl border border-gold/20 bg-gradient-to-b from-gold/10 to-gold/[0.03] p-3.5">
          <p className="mb-2 text-[12px] font-semibold text-gold">O que você desbloqueia no {p.next.name}</p>
          <ul className="grid gap-1.5">
            {p.next.benefits.map((b) => (
              <li key={b} className="flex items-center gap-2.5 text-[13px] text-white/90">
                <span className="grid size-5 shrink-0 place-items-center rounded-full bg-gold/15 text-gold">
                  <Check className="size-3" strokeWidth={3} />
                </span>
                {b}
              </li>
            ))}
          </ul>
        </div>
      )}

      {p.expiring && p.expiring.inDays !== null && (
        <div className="mt-3 flex items-start gap-2.5 rounded-2xl border border-rose/20 bg-gradient-to-r from-rose/12 to-rose/5 px-3 py-2.5 text-[12px] text-white/85">
          <Hourglass className="mt-0.5 size-4 shrink-0 text-rose" aria-hidden />
          <span>
            <b className="text-rose">
              {pts(p.expiring.points)} pts vencem em {p.expiring.inDays} dias.
            </b>{" "}
            Se vencerem antes de você subir, faltarão {pts(p.expiring.gapIfExpired)} pts.
          </span>
        </div>
      )}
      <QueryFooter meta={p.meta} />
    </Card>
  );
}
