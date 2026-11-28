"use client";

import { Check, Lock } from "lucide-react";
import { pts } from "@/lib/format";
import type { TierInfo } from "@/lib/types";
import { TIER_TONE, TierMedal } from "../art";
import { Card, QueryFooter, Ring } from "../ui/primitives";

const LADDER = ["Bronze", "Prata", "Ouro"];

export function TierProgress({ result: t }: { result: TierInfo }) {
  const tone = TIER_TONE[t.current.name] ?? TIER_TONE.Bronze;
  const curIdx = LADDER.indexOf(t.current.name);
  return (
    <Card className="relative overflow-hidden">
      <div className={`pointer-events-none absolute -top-20 -left-10 size-56 rounded-full ${tone.glow} opacity-[0.12] blur-3xl`} />
      <div className="relative flex items-center gap-4">
        <Ring value={t.progressPct} size={108} stroke={9} color="gold">
          <TierMedal tier={t.current.name} size={68} className="animate-float" />
        </Ring>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-medium tracking-wide text-muted uppercase">Seu nível</p>
          <p className={`font-display text-[28px] leading-tight font-bold tracking-[-0.02em] ${tone.text}`}>{t.current.name}</p>
          <span className="mt-1 inline-flex items-center rounded-full bg-white/[0.06] px-2 py-0.5 text-[11px] font-semibold text-white ring-1 ring-white/10 ring-inset">
            {t.current.multiplier.toLocaleString("pt-BR")}x pontos em compras
          </span>
        </div>
      </div>

      {/* escada de níveis */}
      <div className="relative mt-5 flex items-center">
        {LADDER.map((name, i) => {
          const reached = i <= curIdx;
          return (
            <div key={name} className="flex flex-1 items-center last:flex-none">
              <div className="flex flex-col items-center">
                <div className={`rounded-full p-1 ${i === curIdx ? "bg-white/[0.06] ring-1 ring-white/15" : ""} ${reached ? "" : "opacity-60 grayscale-[0.7]"}`}>
                  <TierMedal tier={name} size={30} />
                </div>
                <span className={`mt-1 text-[10.5px] font-semibold ${i === curIdx ? "text-white" : "text-dim"}`}>{name}</span>
              </div>
              {i < LADDER.length - 1 && (
                <div className="mx-1.5 mb-4 h-1 flex-1 overflow-hidden rounded-full bg-white/[0.07]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-gold to-gold-soft"
                    style={{ width: i < curIdx ? "100%" : i === curIdx ? `${t.progressPct}%` : "0%" }}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {t.next ? (
        <>
          <p className="mt-3 text-sm">
            <span className="font-semibold text-gold">{t.progressPct}%</span>
            <span className="text-muted"> do caminho. Faltam </span>
            <span className="font-semibold text-white">{pts(t.pointsToNext)} pts</span>
            <span className="text-muted"> para {t.next.name}</span>
          </p>
          <div className="surface-2 mt-3.5 rounded-2xl p-3.5">
            <div className="mb-2.5 flex items-center gap-2">
              <Lock className="size-3.5 text-gold" aria-hidden />
              <p className="text-[12px] font-semibold text-white">Desbloqueia no {t.next.name}</p>
              <span className="ml-auto text-[11px] text-dim">a partir de {pts(t.next.minPoints)} pts</span>
            </div>
            <ul className="space-y-2">
              {t.next.benefits.map((b) => (
                <li key={b} className="flex items-center gap-2.5 text-[13px] text-white/90">
                  <span className="grid size-5 shrink-0 place-items-center rounded-full bg-gold/15 text-gold">
                    <Check className="size-3" strokeWidth={3} />
                  </span>
                  {b}
                </li>
              ))}
            </ul>
          </div>
        </>
      ) : (
        <p className="mt-3 text-sm font-medium text-mint">Você está no nível máximo. Aproveite todos os benefícios.</p>
      )}
      <QueryFooter meta={t.meta} />
    </Card>
  );
}
