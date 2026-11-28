"use client";

import { ArrowDownLeft, ArrowUpRight, Hourglass } from "lucide-react";
import { CountUp } from "../ui/motion";
import Image from "next/image";
import { brl, pts } from "@/lib/format";
import type { Balance } from "@/lib/types";
import { Card, QueryFooter } from "../ui/primitives";

export function BalanceCard({ result: b }: { result: Balance }) {
  return (
    <Card className="p-2.5">
      <div className="member-card rounded-[18px] p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Image src="/mark.svg" alt="" width={20} height={20} className="size-5" />
            <span className="font-display text-[11px] font-bold tracking-[0.18em] text-white/85 uppercase">Seu saldo</span>
          </div>
          <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold tracking-[0.14em] text-white/80 uppercase ring-1 ring-white/15 ring-inset">
            Disponível
          </span>
        </div>
        <div className="mt-5 flex items-end gap-1.5">
          <span className="font-display text-[46px] leading-none font-bold tracking-[-0.03em] text-gold-grad tabular-nums">
            <CountUp value={b.balance} duration={1100} />
          </span>
          <span className="mb-1 text-sm font-semibold text-gold/80">pts</span>
        </div>
        <p className="mt-1.5 text-[12px] text-white/60">
          valem <span className="font-semibold text-white">{brl(b.valueBRL)}</span> em prêmios
        </p>
      </div>

      <div className="mt-2.5 grid grid-cols-3 gap-2 px-1.5">
        <Stat icon={<ArrowUpRight className="size-3.5" />} label="Ganhos no mês" value={`+${pts(b.earnedThisMonth)}`} tone="text-mint" iconTone="bg-mint/12 text-mint" />
        <Stat icon={<ArrowDownLeft className="size-3.5" />} label="Resgatados" value={pts(b.redeemedTotal)} tone="text-white" iconTone="bg-violet/15 text-violet-soft" />
        <Stat
          icon={<Hourglass className="size-3.5" />}
          label="A vencer"
          value={pts(b.expiring.points)}
          tone={b.expiring.points ? "text-rose" : "text-white"}
          iconTone={b.expiring.points ? "bg-rose/12 text-rose" : "bg-white/5 text-muted"}
        />
      </div>

      <div className="px-1.5">
        {b.expiring.points > 0 && b.expiring.inDays !== null && (
          <div className="mt-2.5 flex items-center gap-2.5 rounded-2xl border border-rose/20 bg-gradient-to-r from-rose/12 to-rose/5 px-3 py-2.5 text-[12.5px] text-rose">
            <Hourglass className="size-4 shrink-0" aria-hidden />
            <span className="text-white/85">
              <b className="text-rose">{pts(b.expiring.points)} pts</b> vencem em <b className="text-rose">{b.expiring.inDays} dias</b>. Use antes de perder.
            </span>
          </div>
        )}
        <QueryFooter meta={b.meta} />
      </div>
    </Card>
  );
}

function Stat({ icon, label, value, tone, iconTone }: { icon: React.ReactNode; label: string; value: string; tone: string; iconTone: string }) {
  return (
    <div className="surface-2 rounded-2xl px-2.5 py-2.5">
      <span className={`grid size-6 place-items-center rounded-lg ${iconTone}`} aria-hidden>
        {icon}
      </span>
      <p className={`mt-2 font-display text-[17px] leading-none font-semibold tabular-nums ${tone}`}>{value}</p>
      <p className="mt-1 text-[10.5px] leading-tight text-dim">{label}</p>
    </div>
  );
}
