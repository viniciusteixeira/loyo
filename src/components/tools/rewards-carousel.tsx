"use client";

import { Check, Copy, Lock } from "lucide-react";
import { useRef, useState } from "react";
import { confetti, vibrate } from "@/lib/feedback";
import { postJSON, pts, rid, shortDate } from "@/lib/format";
import type { RewardItem, Rewards } from "@/lib/types";
import { useLoyo } from "../loyo-store";
import { Art } from "../art";
import { Bar, Button, Card, Coin, Pill, QueryFooter, SectionTitle } from "../ui/primitives";

type RedeemResult = { code: string; newBalance: number; rewardName: string; icon: string; cost: number };

/** Botão Resgatar → POST /api/redeem direto (sem LLM). Idempotente por requestId. */
export function RedeemButton({ reward, className = "", onDone }: { reward: RewardItem; className?: string; onDone?: (r: RedeemResult) => void }) {
  const { balance, setBalance } = useLoyo();
  const requestId = useRef(rid()); // mesmo id em cliques repetidos → sem resgate duplicado
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<RedeemResult | null>(null);

  const live = balance ?? 0;
  const missing = Math.max(0, reward.cost - live);
  const blocked = reward.locked || reward.alreadyRedeemed;

  async function go() {
    setLoading(true);
    setError(null);
    try {
      const r = await postJSON<RedeemResult>("/api/redeem", { rewardId: reward.id, requestId: requestId.current });
      setBalance(r.newBalance);
      setDone(r);
      onDone?.(r);
      vibrate([30, 40, 60]);
      void confetti();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  if (done) return <RedeemSuccess r={done} />;
  return (
    <div className={className}>
      <Button
        className="w-full"
        variant={reward.cost === 0 ? "gold" : "primary"}
        disabled={blocked || missing > 0}
        loading={loading}
        onClick={go}
      >
        {reward.locked ? (
          <>
            <Lock className="size-3.5" aria-hidden /> {shortDate(reward.availableFrom)}
          </>
        ) : reward.alreadyRedeemed ? (
          <>
            <Check className="size-3.5" aria-hidden /> Já resgatado
          </>
        ) : missing > 0
          ? `Faltam ${pts(missing)} pts`
          : reward.cost === 0
            ? "Pegar grátis"
            : "Resgatar"}
      </Button>
      {error && <p className="mt-1.5 text-center text-[11px] text-rose">{error}</p>}
    </div>
  );
}

export function RedeemSuccess({ r }: { r: RedeemResult }) {
  const [copied, setCopied] = useState(false);
  function copy() {
    navigator.clipboard?.writeText(r.code).catch(() => {});
    setCopied(true);
    vibrate(15);
    window.setTimeout(() => setCopied(false), 1800);
  }
  return (
    <div className="animate-rise relative w-full min-w-0 overflow-hidden rounded-2xl border border-mint/25 bg-gradient-to-b from-mint/[0.14] via-mint/[0.05] to-transparent text-center">
      <div className="pointer-events-none absolute -top-12 left-1/2 size-32 -translate-x-1/2 rounded-full bg-mint/25 blur-2xl" />
      <div className="relative px-3 pt-3.5 pb-3">
        <div className="relative mx-auto w-fit">
          <Art name={r.icon} size={54} alt="" className="animate-pop drop-shadow-[0_8px_12px_rgba(0,0,0,0.45)]" />
          <span className="absolute -right-1 -bottom-0.5 grid size-5 place-items-center rounded-full bg-mint text-ink ring-2 ring-card">
            <Check className="size-3" strokeWidth={3.5} aria-hidden />
          </span>
        </div>
        <p className="mt-1.5 font-display text-[15px] font-bold text-mint">Resgate confirmado</p>
        <p className="truncate text-[11px] text-muted">
          {r.rewardName}
          {r.cost ? ` · −${pts(r.cost)} pts` : ""}
        </p>
      </div>
      {/* picote do ticket */}
      <div className="relative flex items-center" aria-hidden>
        <span className="-ml-2 size-4 shrink-0 rounded-full bg-card ring-1 ring-mint/25" />
        <span className="mx-1 h-px flex-1 border-t border-dashed border-mint/35" />
        <span className="-mr-2 size-4 shrink-0 rounded-full bg-card ring-1 ring-mint/25" />
      </div>
      <div className="relative px-3 pt-2 pb-3">
        <p className="text-[9.5px] font-semibold tracking-[0.14em] text-dim uppercase">Código de resgate</p>
        <button
          onClick={copy}
          className="mt-1.5 flex w-full min-w-0 items-center justify-center gap-2 rounded-xl bg-black/35 px-2.5 py-2 ring-1 ring-white/10 transition ring-inset hover:ring-mint/50 active:scale-[0.98]"
          title="Copiar código"
          aria-label={`Copiar código ${r.code}`}
        >
          <span className="truncate font-mono text-[12.5px] font-bold tracking-[0.08em] text-white">{r.code}</span>
          {copied ? <Check className="size-3.5 shrink-0 text-mint" aria-hidden /> : <Copy className="size-3.5 shrink-0 text-mint" aria-hidden />}
        </button>
        <p className="mt-1.5 text-[10px] text-dim" aria-live="polite">
          {copied ? "Copiado para a área de transferência" : "Toque para copiar"}
        </p>
      </div>
    </div>
  );
}

const STAGE: Record<string, string> = {
  Compras: "from-[#3A2380] via-[#22164F] to-[#15101F]",
  Jogos: "from-[#5A3E0E] via-[#2C2010] to-[#15121A]",
  Experiências: "from-[#6A1A33] via-[#33121F] to-[#16101A]",
  Grátis: "from-[#0F5440] via-[#0F2A24] to-[#11161A]",
};

function stageFor(category: string) {
  return STAGE[category] ?? STAGE.Compras;
}

function RewardTile({ item }: { item: RewardItem }) {
  const { balance } = useLoyo();
  const live = balance ?? 0;
  const missing = Math.max(0, item.cost - live);
  const pct = item.cost ? Math.min(100, (live / item.cost) * 100) : 100;
  const dimmed = item.locked || item.alreadyRedeemed;
  return (
    <article className="surface-2 flex w-[min(74vw,228px)] shrink-0 snap-start flex-col overflow-hidden rounded-[22px]">
      <div className={`relative grid h-[132px] place-items-center overflow-hidden bg-gradient-to-b ${stageFor(item.category)}`}>
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_80%_at_50%_0%,rgba(255,255,255,0.14),transparent_60%)]" />
        <div className="pointer-events-none absolute inset-x-10 bottom-3.5 h-5 rounded-full bg-black/45 blur-md" />
        <Art
          name={item.icon}
          size={100}
          alt={item.name}
          className={`relative drop-shadow-[0_12px_16px_rgba(0,0,0,0.5)] transition ${dimmed ? "opacity-55 saturate-50" : ""}`}
        />
        <div className="absolute inset-x-2.5 top-2.5 flex items-start justify-between gap-2">
          <span>
            {item.badge && <Pill tone={item.badge === "Novo" ? "mint" : item.badge === "Mais trocado" ? "gold" : "violet"}>{item.badge}</Pill>}
          </span>
          {item.locked ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-black/55 px-2 py-0.5 text-[10.5px] font-semibold text-white/85 ring-1 ring-white/10 backdrop-blur ring-inset">
              <Lock className="size-3" aria-hidden /> Em breve
            </span>
          ) : item.alreadyRedeemed ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-mint/20 px-2 py-0.5 text-[10.5px] font-semibold text-mint ring-1 ring-mint/30 backdrop-blur ring-inset">
              <Check className="size-3" strokeWidth={3} aria-hidden /> Resgatado
            </span>
          ) : null}
        </div>
        <span className="absolute bottom-2 left-3 text-[9.5px] font-semibold tracking-[0.14em] text-white/45 uppercase">{item.category}</span>
      </div>
      <div className="flex flex-1 flex-col p-3.5">
        <p className="text-[14px] leading-tight font-semibold tracking-[-0.01em]">{item.name}</p>
        <p className="mt-1 line-clamp-2 min-h-[30px] text-[11.5px] leading-snug text-dim">{item.description}</p>
        <div className="mt-3 flex items-center gap-1.5">
          <Coin size={18} />
          <span className="font-display text-[19px] leading-none font-bold text-gold-grad tabular-nums">{item.cost ? pts(item.cost) : "Grátis"}</span>
          {item.cost > 0 && <span className="text-[11px] font-semibold text-gold/70">pts</span>}
        </div>
        <div className="mt-2.5 mb-3 h-[18px]">
          {missing > 0 && !dimmed ? (
            <>
              <Bar value={pct} color="gold" className="h-1" />
              <p className="mt-1 text-[10.5px] text-dim tabular-nums">
                {pts(live)} de {pts(item.cost)} pts
              </p>
            </>
          ) : !dimmed ? (
            <p className="text-[10.5px] font-semibold text-mint">Disponível com seu saldo</p>
          ) : item.locked ? (
            <p className="text-[10.5px] text-dim">Libera em {shortDate(item.availableFrom)}</p>
          ) : (
            <p className="text-[10.5px] text-dim">Você já resgatou este prêmio</p>
          )}
        </div>
        <RedeemButton reward={item} className="mt-auto" />
      </div>
    </article>
  );
}

export function RewardsCarousel({ result }: { result: Rewards }) {
  const { balance } = useLoyo();
  const live = balance ?? result.balance;
  const affordable = result.items.filter((i) => i.cost <= live && !i.locked).length;
  return (
    <Card className="px-0">
      <div className="px-4">
        <SectionTitle
          icon={<Art name="gift" size={34} alt="" />}
          sub={`${affordable} disponíve${affordable === 1 ? "l" : "is"} com seu saldo`}
          right={
            <span className="inline-flex items-center gap-1 rounded-full bg-gold/10 py-0.5 pr-2 pl-0.5 text-[11.5px] font-semibold text-gold ring-1 ring-gold/20 ring-inset">
              <Coin size={16} /> {pts(live)}
            </span>
          }
        >
          {result.onlyAffordable ? "Você já pode trocar" : "Trocar pontos"}
        </SectionTitle>
      </div>
      {result.items.length === 0 ? (
        <p className="px-4 text-sm text-muted">Nada disponível com seu saldo atual. Veja as missões para ganhar mais.</p>
      ) : (
        <div className="no-scrollbar flex snap-x snap-mandatory gap-2.5 overflow-x-auto scroll-px-4 px-4 pb-1">
          {result.items.map((i) => (
            <RewardTile key={i.id} item={i} />
          ))}
        </div>
      )}
      <div className="px-4">
        <QueryFooter meta={result.meta} />
      </div>
    </Card>
  );
}
