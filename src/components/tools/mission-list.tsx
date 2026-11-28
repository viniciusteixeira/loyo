"use client";

import { Check, Clock } from "lucide-react";
import { pts } from "@/lib/format";
import type { MissionItem, Missions } from "@/lib/types";
import { Art } from "../art";
import { Bar, Card, Coin, QueryFooter, SectionTitle } from "../ui/primitives";

/** Tom do tile por tipo de missão. */
const TILE: Record<string, string> = {
  bag: "from-gold/25 to-gold/5 ring-gold/25",
  review: "from-violet/25 to-violet/5 ring-violet/25",
  streak: "from-rose/25 to-rose/5 ring-rose/25",
  referral: "from-mint/25 to-mint/5 ring-mint/25",
};

function Steps({ progress, target, done }: { progress: number; target: number; done: boolean }) {
  return (
    <div className="flex flex-1 gap-1" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={target}>
      {Array.from({ length: target }, (_, i) => (
        <span
          key={i}
          className={`h-2 flex-1 rounded-full ${
            i < progress ? (done ? "bg-mint" : "bg-gradient-to-r from-violet to-violet/70") : "bg-white/[0.08]"
          }`}
        />
      ))}
    </div>
  );
}

function deadlineLabel(d: number) {
  if (d <= 0) return "Termina hoje";
  if (d === 1) return "Último dia amanhã";
  return `${d} dias restantes`;
}

export function MissionRow({ m }: { m: MissionItem }) {
  const pct = Math.min(100, (m.progress / Math.max(1, m.target)) * 100);
  const urgent = !m.completed && m.daysLeft <= 3;
  const tile = TILE[m.icon] ?? TILE.review;
  return (
    <li className={`surface-2 list-none rounded-2xl p-3 ${m.completed ? "opacity-90" : ""}`}>
      <div className="flex items-center gap-3">
        <span
          className={`relative grid size-[52px] shrink-0 place-items-center rounded-2xl bg-gradient-to-b ring-1 ring-inset ${tile}`}
        >
          <Art name={m.icon} size={40} alt="" />
          {m.completed && (
            <span className="absolute -right-1 -bottom-1 grid size-5 place-items-center rounded-full bg-mint text-ink ring-2 ring-card-2">
              <Check className="size-3" strokeWidth={3.5} aria-hidden />
            </span>
          )}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className={`text-[13.5px] leading-snug font-semibold ${m.completed ? "text-white/70" : ""}`}>{m.title}</p>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-gold/10 py-0.5 pr-2 pl-0.5 font-display text-[12px] font-bold text-gold ring-1 ring-gold/20 ring-inset">
              <Coin size={15} />+{pts(m.points)}
            </span>
          </div>
          <div className="mt-2 flex items-center gap-2">
            {m.target <= 7 ? (
              <Steps progress={m.progress} target={m.target} done={m.completed} />
            ) : (
              <Bar value={pct} color={m.completed ? "mint" : "violet"} className="h-2" />
            )}
            <span className="shrink-0 font-display text-[11.5px] font-semibold text-white/80 tabular-nums">
              {m.progress}/{m.target}
            </span>
          </div>
          <span
            className={`mt-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-semibold ring-1 ring-inset ${
              m.completed
                ? "bg-mint/10 text-mint ring-mint/20"
                : urgent
                  ? "bg-rose/10 text-rose ring-rose/25"
                  : "bg-white/[0.04] text-dim ring-white/10"
            }`}
          >
            {m.completed ? <Check className="size-3" strokeWidth={3} aria-hidden /> : <Clock className="size-3" aria-hidden />}
            {m.completed ? "Concluída" : deadlineLabel(m.daysLeft)}
          </span>
        </div>
      </div>
    </li>
  );
}

export function MissionList({ result }: { result: Missions }) {
  const done = result.items.filter((m) => m.completed).length;
  const total = result.items.length;
  return (
    <Card>
      <SectionTitle icon={<Art name="target" size={34} alt="" />} sub={`${done} de ${total} concluídas`}>
        Missões
      </SectionTitle>
      <div className="mb-3 flex items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-gold/15 via-gold/[0.06] to-transparent px-3 py-2.5 ring-1 ring-gold/20 ring-inset">
        <div>
          <p className="text-[10.5px] font-medium tracking-wide text-dim uppercase">Você pode ganhar</p>
          <p className="flex items-center gap-1.5 font-display text-xl font-bold text-gold tabular-nums">
            <Coin size={20} />+{pts(result.potentialPoints)} pts
          </p>
        </div>
        <div className="flex gap-1" aria-hidden>
          {result.items.map((m) => (
            <span key={m.id} className={`size-2 rounded-full ${m.completed ? "bg-mint" : "bg-white/15"}`} />
          ))}
        </div>
      </div>
      <ul className="space-y-2">
        {result.items.map((m) => (
          <MissionRow key={m.id} m={m} />
        ))}
      </ul>
      <QueryFooter meta={result.meta} />
    </Card>
  );
}
