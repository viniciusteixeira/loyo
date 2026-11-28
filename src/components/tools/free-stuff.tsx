"use client";

import { Check, Flame, Gift } from "lucide-react";
import { useState } from "react";
import { confetti, vibrate } from "@/lib/feedback";
import { postJSON } from "@/lib/format";
import type { FreeStuff as Free } from "@/lib/types";
import { Art } from "../art";
import { WheelGame } from "../games/wheel-game";
import { useLoyo } from "../loyo-store";
import { Button, Card, QueryFooter, SectionTitle } from "../ui/primitives";
import { RedeemButton } from "./rewards-carousel";

export function FreeStuff({ result }: { result: Free }) {
  const { setBalance } = useLoyo();
  const [showWheel, setShowWheel] = useState(false);
  const [checkin, setCheckin] = useState(result.checkin);
  const [ciLoading, setCiLoading] = useState(false);
  const [ciMsg, setCiMsg] = useState<string | null>(null);
  const spinAvailable = !result.dailySpin.usedToday || result.dailySpin.extraSpins > 0;

  async function doCheckin() {
    setCiLoading(true);
    try {
      const r = await postJSON<{ points: number; streak: number; newBalance: number; missionBonus: number }>("/api/checkin");
      setCheckin({ ...checkin, streak: r.streak, doneToday: true });
      setBalance(r.newBalance);
      setCiMsg(`+${r.points} pts${r.missionBonus ? ` e missão concluída: +${r.missionBonus}!` : ""}`);
      vibrate(40);
      if (r.missionBonus) void confetti();
    } catch (e) {
      setCiMsg((e as Error).message);
    } finally {
      setCiLoading(false);
    }
  }

  const days = Array.from({ length: 7 }, (_, i) => i < checkin.streak);
  const WEEK = ["D", "S", "T", "Q", "Q", "S", "S"];

  return (
    <Card>
      <SectionTitle icon={<Art name="package" size={34} alt="" />} sub="Sem gastar nenhum ponto">
        Grátis pra você
      </SectionTitle>

      {/* Giro diário */}
      <div className="relative overflow-hidden rounded-2xl border border-violet/25 bg-gradient-to-br from-[#3A2380] via-[#23164F] to-[#17122A] p-3.5">
        <div className="pointer-events-none absolute -top-8 -right-6 size-32 rounded-full bg-gold/20 blur-2xl" />
        <div className="relative flex items-center gap-3">
          <Art name="spin" size={58} alt="" className={spinAvailable ? "animate-float" : "opacity-60 grayscale"} />
          <div className="min-w-0 flex-1">
            <p className="font-display text-[15px] font-semibold">Giro diário</p>
            <p className="text-[11.5px] text-white/65">
              {spinAvailable
                ? result.dailySpin.usedToday
                  ? `Você tem ${result.dailySpin.extraSpins} giro(s) extra`
                  : "Disponível agora · 10 a 500 pts"
                : "Já usado hoje · volta amanhã"}
            </p>
          </div>
          {!showWheel && (
            <Button variant="gold" disabled={!spinAvailable} onClick={() => setShowWheel(true)}>
              Girar agora
            </Button>
          )}
        </div>
        {showWheel && (
          <div className="relative mt-3">
            <WheelGame compact />
          </div>
        )}
      </div>

      {/* Check-in (sequência) */}
      <div className="surface-2 mt-2.5 rounded-2xl p-3.5">
        <div className="flex items-center gap-3">
          <Art name="flame" size={44} alt="" className={checkin.streak > 0 ? "" : "opacity-50 grayscale"} />
          <div className="min-w-0 flex-1">
            <p className="text-[13.5px] font-semibold">
              Sequência de <span className="text-gold">{checkin.streak} dias</span>
            </p>
            <p className="text-[11px] text-muted">+{checkin.pointsPerDay} pts por dia · 7 seguidos = bônus</p>
          </div>
          <Button className="shrink-0" variant={checkin.doneToday ? "ghost" : "primary"} disabled={checkin.doneToday} loading={ciLoading} onClick={doCheckin}>
            {checkin.doneToday ? (
              <>
                <Check className="size-3.5" /> Feito
              </>
            ) : (
              "Fazer check-in"
            )}
          </Button>
        </div>
        <div className="mt-3.5 flex justify-between gap-1" aria-label={`${checkin.streak} de 7 dias seguidos`}>
          {days.map((on, i) => (
            <div key={i} className="flex flex-1 flex-col items-center gap-1">
              <span
                className={`grid size-8 place-items-center rounded-full text-[11px] font-bold ${
                  on
                    ? "bg-gradient-to-b from-gold-soft to-gold text-[#2A1A00] shadow-[inset_0_1px_0_rgba(255,255,255,0.5),0_3px_10px_-3px_rgba(245,184,61,0.7)]"
                    : i === checkin.streak
                      ? "border border-dashed border-gold/50 text-gold/80"
                      : "bg-white/[0.05] text-dim"
                }`}
              >
                {on ? (
                  <Flame className="size-4 fill-current" strokeWidth={2.2} aria-hidden />
                ) : i === 6 ? (
                  <Gift className="size-3.5" aria-hidden />
                ) : (
                  <Flame className="size-3.5" strokeWidth={1.8} aria-hidden />
                )}
              </span>
              <span className={`text-[9.5px] ${on ? "font-semibold text-gold/90" : "text-dim"}`}>{WEEK[i]}</span>
            </div>
          ))}
        </div>
        {ciMsg && <p className="mt-2.5 text-[11.5px] font-medium text-mint">{ciMsg}</p>}
      </div>

      {/* Itens de 0 pts */}
      <div className="mt-2.5 space-y-2">
        {result.items.map((it) => (
          <div key={it.id} className="surface-2 flex flex-wrap items-center gap-3 rounded-2xl p-3">
            <span className={`grid size-[52px] shrink-0 place-items-center rounded-2xl bg-gradient-to-b from-mint/15 to-mint/[0.03] ring-1 ring-mint/15 ring-inset ${it.locked ? "opacity-60 grayscale" : ""}`}>
              <Art name={it.icon} size={42} alt="" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[13.5px] font-semibold">{it.name}</p>
              <p className="text-[11px] text-dim">{it.description}</p>
            </div>
            <RedeemButton reward={it} className="w-full sm:w-[156px] sm:shrink-0" />
          </div>
        ))}
      </div>
      <QueryFooter meta={result.meta} />
    </Card>
  );
}
