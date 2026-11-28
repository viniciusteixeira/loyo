"use client";

import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { pts } from "@/lib/format";
import type { History, HistoryEntry } from "@/lib/types";
import { Art, type ArtName } from "../art";
import { Card, QueryFooter, SectionTitle } from "../ui/primitives";

type Cat = { art: ArtName; label: string; tint: string };

/** Categoria pelo texto do lançamento (o extrato só expõe a descrição). */
function categoryOf(reason: string): Cat {
  const r = reason.toLowerCase();
  if (r.startsWith("compra")) return { art: "bag", label: "Compra", tint: "from-gold/20 to-gold/5 ring-gold/20" };
  if (r.startsWith("resgate")) return { art: "coupon", label: "Resgate", tint: "from-rose/20 to-rose/5 ring-rose/20" };
  if (r.startsWith("check-in")) return { art: "streak", label: "Check-in", tint: "from-violet/20 to-violet/5 ring-violet/20" };
  if (r.startsWith("missão")) return { art: "star", label: "Missão", tint: "from-mint/20 to-mint/5 ring-mint/20" };
  if (/roleta|caixa|raspadinha|jogada/.test(r)) return { art: "coins", label: "Jogo", tint: "from-gold/20 to-gold/5 ring-gold/20" };
  return { art: "gift", label: "Bônus", tint: "from-violet/20 to-violet/5 ring-violet/20" };
}

const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

function dayLabel(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  const yest = new Date();
  yest.setDate(today.getDate() - 1);
  if (dayKey(d) === dayKey(today)) return "Hoje";
  if (dayKey(d) === dayKey(yest)) return "Ontem";
  const s = d.toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "short" }).replace(/\./g, "");
  return s.charAt(0).toUpperCase() + s.slice(1);
}

const hour = (iso: string) => new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

function groupByDay(items: HistoryEntry[]) {
  const groups: { key: string; label: string; items: HistoryEntry[]; net: number }[] = [];
  for (const e of items) {
    const key = dayKey(new Date(e.createdAt));
    let g = groups.find((x) => x.key === key);
    if (!g) {
      g = { key, label: dayLabel(e.createdAt), items: [], net: 0 };
      groups.push(g);
    }
    g.items.push(e);
    g.net += e.delta;
  }
  return groups;
}

export function HistoryTimeline({ result }: { result: History }) {
  const inSum = result.items.filter((e) => e.delta > 0).reduce((a, e) => a + e.delta, 0);
  const outSum = result.items.filter((e) => e.delta < 0).reduce((a, e) => a - e.delta, 0);
  const groups = groupByDay(result.items);
  return (
    <Card>
      <SectionTitle icon={<Art name="coins" size={34} alt="" />} sub={`Últimos ${result.items.length} lançamentos`}>
        Extrato
      </SectionTitle>
      <div className="mb-4 grid grid-cols-2 gap-2">
        <div className="surface-2 flex items-center gap-2.5 rounded-2xl px-3 py-2.5">
          <span className="grid size-8 place-items-center rounded-full bg-mint/15 text-mint">
            <ArrowDownLeft className="size-4" aria-hidden />
          </span>
          <div>
            <p className="text-[10.5px] text-dim">Entradas</p>
            <p className="font-display text-base leading-tight font-bold text-mint tabular-nums">+{pts(inSum)}</p>
          </div>
        </div>
        <div className="surface-2 flex items-center gap-2.5 rounded-2xl px-3 py-2.5">
          <span className="grid size-8 place-items-center rounded-full bg-rose/15 text-rose">
            <ArrowUpRight className="size-4" aria-hidden />
          </span>
          <div>
            <p className="text-[10.5px] text-dim">Saídas</p>
            <p className="font-display text-base leading-tight font-bold text-rose tabular-nums">−{pts(outSum)}</p>
          </div>
        </div>
      </div>
      {groups.length === 0 && <p className="py-6 text-center text-[13px] text-dim">Nenhum lançamento ainda.</p>}
      <div className="space-y-4">
        {groups.map((g) => (
          <section key={g.key}>
            <header className="mb-1.5 flex items-center justify-between px-1">
              <h4 className="text-[11px] font-semibold tracking-wider text-dim uppercase">{g.label}</h4>
              <span className={`font-display text-[11px] font-semibold tabular-nums ${g.net >= 0 ? "text-mint/80" : "text-rose/80"}`}>
                {g.net >= 0 ? "+" : "−"}
                {pts(Math.abs(g.net))}
              </span>
            </header>
            <ol className="surface-2 divide-y divide-white/[0.06] overflow-hidden rounded-2xl">
              {g.items.map((e) => {
                const pos = e.delta >= 0;
                const c = categoryOf(e.reason);
                return (
                  <li key={e.id} className="flex items-center gap-3 px-3 py-2.5">
                    <span className={`grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-b ring-1 ring-inset ${c.tint}`}>
                      <Art name={c.art} size={28} alt="" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13.5px] font-medium">{e.reason}</p>
                      <p className="text-[11px] text-dim">
                        {c.label} · {hour(e.createdAt)}
                      </p>
                    </div>
                    <span className={`shrink-0 font-display text-[14px] font-bold tabular-nums ${pos ? "text-mint" : "text-rose"}`}>
                      {pos ? "+" : "−"}
                      {pts(Math.abs(e.delta))}
                    </span>
                  </li>
                );
              })}
            </ol>
          </section>
        ))}
      </div>
      <QueryFooter meta={result.meta} />
    </Card>
  );
}
