"use client";

import { Check, Target } from "lucide-react";
import { useLoyo } from "../loyo-store";
import { pts } from "@/lib/format";
import type { RewardGap as Gap } from "@/lib/types";
import { Art } from "../art";
import { Card, Coin, Pill, QueryFooter, Ring } from "../ui/primitives";
import { MissionRow } from "./mission-list";
import { RedeemButton } from "./rewards-carousel";

const STAGE: Record<string, string> = {
  Compras: "from-[#3A2380] via-[#22164F] to-[#15101F]",
  Jogos: "from-[#5A3E0E] via-[#2C2010] to-[#15121A]",
  Experiências: "from-[#6A1A33] via-[#33121F] to-[#16101A]",
  Grátis: "from-[#0F5440] via-[#0F2A24] to-[#11161A]",
};

export function RewardGap({ result: g }: { result: Gap }) {
  const { balance: live } = useLoyo();
  if (!g.reward)
    return (
      <Card>
        <p className="text-sm text-muted">Não encontrei esse prêmio no catálogo.</p>
        <QueryFooter meta={g.meta} />
      </Card>
    );
  const balance = live ?? g.balance;
  const gap = Math.max(0, g.reward.cost - balance);
  const pct = g.reward.cost ? Math.min(100, (balance / g.reward.cost) * 100) : 100;
  const ready = gap === 0;
  return (
    <Card className="overflow-hidden !p-0">
      {/* hero */}
      <div className={`relative overflow-hidden bg-gradient-to-b ${STAGE[g.reward.category] ?? STAGE.Compras} px-4 pt-4 pb-5`}>
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(90%_70%_at_30%_0%,rgba(255,255,255,0.14),transparent_60%)]" />
        <div className="relative flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold tracking-[0.14em] text-white/60 uppercase">
            <Target className="size-3.5" aria-hidden /> Sua meta
          </span>
          {g.reward.badge && <Pill tone="gold">{g.reward.badge}</Pill>}
        </div>
        <div className="relative mt-3 flex items-center gap-4">
          <Ring value={pct} size={112} stroke={7} color={ready ? "mint" : "gold"}>
            <div className="grid size-[84px] place-items-center rounded-full bg-black/30 ring-1 ring-white/10 ring-inset">
              <Art name={g.reward.icon} size={64} alt={g.reward.name} className="drop-shadow-[0_8px_12px_rgba(0,0,0,0.5)]" />
            </div>
          </Ring>
          <div className="min-w-0 flex-1">
            <p className="font-display text-[19px] leading-tight font-bold tracking-[-0.01em]">{g.reward.name}</p>
            <p className="mt-0.5 line-clamp-2 text-[11.5px] leading-snug text-white/55">{g.reward.description}</p>
            <p className="mt-2 inline-flex items-center gap-1.5">
              <Coin size={17} />
              <span className="font-display text-[17px] leading-none font-bold text-gold-grad tabular-nums">{pts(g.reward.cost)}</span>
              <span className="text-[11px] font-semibold text-gold/70">pts</span>
            </p>
          </div>
        </div>
      </div>

      <div className="px-4 pt-4 pb-4">
        {/* status */}
        <div className="flex items-end justify-between gap-3 rounded-2xl bg-white/[0.03] px-3.5 py-3 ring-1 ring-white/[0.06] ring-inset">
          {ready ? (
            <div className="flex items-center gap-2.5">
              <span className="grid size-8 place-items-center rounded-full bg-mint/15 text-mint ring-1 ring-mint/30 ring-inset">
                <Check className="size-4" strokeWidth={3} aria-hidden />
              </span>
              <div>
                <p className="text-[15px] font-bold text-mint">Você já pode resgatar</p>
                <p className="text-[11px] text-dim tabular-nums">Saldo de {pts(balance)} pts</p>
              </div>
            </div>
          ) : (
            <div>
              <p className="text-[10.5px] font-semibold tracking-[0.12em] text-dim uppercase">Faltam</p>
              <p className="mt-0.5 flex items-baseline gap-1">
                <span className="font-display text-[26px] leading-none font-bold text-gold-grad tabular-nums">{pts(gap)}</span>
                <span className="text-[12px] font-semibold text-gold/70">pts</span>
              </p>
            </div>
          )}
          <div className="text-right">
            <p className="font-display text-[15px] leading-none font-bold tabular-nums">{Math.floor(pct)}%</p>
            <p className="mt-1 text-[10.5px] text-dim tabular-nums">
              {pts(balance)} / {pts(g.reward.cost)}
            </p>
          </div>
        </div>

        {ready ? (
          <RedeemButton reward={g.reward} className="mt-3.5 w-full" />
        ) : (
          g.missions.length > 0 && (
            <div className="mt-4">
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="text-[12.5px] font-semibold">{g.coversGap ? "Missões que fecham a diferença" : "Missões que te deixam mais perto"}</p>
                <Pill tone={g.coversGap ? "mint" : "gold"}>+{pts(g.missionsTotal)} pts</Pill>
              </div>
              <ul className="space-y-2">
                {g.missions.map((m) => (
                  <MissionRow key={m.id} m={m} />
                ))}
              </ul>
            </div>
          )
        )}
        <QueryFooter meta={g.meta} />
      </div>
    </Card>
  );
}
