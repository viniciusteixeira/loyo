import "server-only";
import type { LevelUpPlan } from "./advisor-types";
import { getBalance, getTier, listFreeRewards, listMissions } from "./loyalty";
import type { MissionItem, QueryMeta } from "./types";

const n = (v: number) => v.toLocaleString("pt-BR");
const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const brlCents = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const q = (s: string) => `“${s}”`;
const list = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} e ${xs[xs.length - 1]}`);

function mergeMeta(metas: QueryMeta[]): QueryMeta {
  return {
    sql: metas.map((m) => m.sql).join("\n\n"),
    ms: metas.reduce((a, m) => a + m.ms, 0),
    rows_read: metas.reduce((a, m) => a + m.rows_read, 0),
  };
}

function lexLess(a: number[], b: number[]) {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] < b[i];
  return false;
}

/**
 * Menor combinação de missões que cobre o gap.
 * Critério: menos missões → menos passos restantes → menor sobra → prazo mais curto primeiro.
 */
export function bestMissionCombo(missions: MissionItem[], gap: number) {
  const open = missions.filter((m) => !m.completed && m.daysLeft > 0).slice(0, 12);
  let best: { set: MissionItem[]; key: number[] } | null = null;
  for (let mask = 1; mask < 1 << open.length; mask++) {
    const set = open.filter((_, i) => mask & (1 << i));
    const total = set.reduce((a, m) => a + m.points, 0);
    if (total < gap) continue;
    const steps = set.reduce((a, m) => a + (m.target - m.progress), 0);
    const key = [set.length, steps, total - gap, Math.min(...set.map((m) => m.daysLeft))];
    if (!best || lexLess(key, best.key)) best = { set, key };
  }
  if (best) return { set: best.set, covers: true };
  // nenhuma combinação fecha: todas as abertas, mais pontos primeiro
  return { set: [...open].sort((a, b) => b.points - a.points), covers: false };
}

export async function levelUpPlan(userId: string): Promise<LevelUpPlan> {
  const [tier, missions, free, bal] = await Promise.all([
    getTier(userId),
    listMissions(userId),
    listFreeRewards(userId),
    getBalance(userId),
  ]);
  const meta = mergeMeta([tier.meta, missions.meta, free.meta, bal.meta]);
  const current = { name: tier.current.name, minPoints: tier.current.minPoints, multiplier: tier.current.multiplier };

  const quickWins: LevelUpPlan["quickWins"] = [];
  if (!free.checkin.doneToday)
    quickWins.push({ id: "checkin", label: `Check-in de hoje (sequência de ${free.checkin.streak} dias)`, points: free.checkin.pointsPerDay });
  if (!free.dailySpin.usedToday) quickWins.push({ id: "spin", label: "Giro grátis da roleta", points: 500, upTo: true });

  if (!tier.next) {
    return {
      balance: tier.balance,
      current,
      next: null,
      progressPct: 100,
      gap: 0,
      missions: [],
      missionsTotal: 0,
      coversGap: true,
      projected: tier.balance,
      urgentDays: null,
      quickWins,
      purchaseBRL: 0,
      purchaseAfterMissionsBRL: 0,
      expiring: null,
      summary: `Você já está no ${current.name}, o nível máximo. Continue acumulando para manter o status e trocar por prêmios.`,
      meta,
    };
  }

  const gap = tier.pointsToNext;
  const { set, covers } = bestMissionCombo(missions.items, gap);
  const missionsTotal = set.reduce((a, m) => a + m.points, 0);
  const projected = tier.balance + missionsTotal;
  const urgentDays = set.length ? Math.min(...set.map((m) => m.daysLeft)) : null;
  const perReal = Math.max(1, current.multiplier); // 1 pt por R$1 × multiplicador
  const purchaseBRL = Math.ceil(gap / perReal);
  const purchaseAfterMissionsBRL = covers ? 0 : Math.ceil(Math.max(0, gap - missionsTotal) / perReal);

  const exp = bal.expiring.points > 0 ? bal.expiring : null;
  const expiring = exp ? { points: exp.points, inDays: exp.inDays, gapIfExpired: gap + exp.points } : null;

  // resumo em linguagem natural, só com números do banco
  const parts: string[] = [`Faltam ${n(gap)} pts para o ${tier.next.name} (você está em ${tier.progressPct}% do caminho).`];
  if (set.length && covers) {
    const names = set.map((m) => `${q(m.title)} (+${n(m.points)})`);
    const extra = projected - tier.next.minPoints;
    parts.push(
      `Complete ${list(names)}: você chega a ${n(projected)} pts${extra > 0 ? `, ${n(extra)} acima do necessário` : ""}.`,
    );
    if (urgentDays !== null && urgentDays <= 3) parts.push(`Corra: uma delas termina em ${urgentDays} dia${urgentDays > 1 ? "s" : ""}.`);
  } else if (set.length) {
    parts.push(
      `Todas as missões somam +${n(missionsTotal)}; o resto (${n(gap - missionsTotal)} pts) sai com ${brl(purchaseAfterMissionsBRL)} em compras.`,
    );
  } else {
    parts.push(`Sem missões abertas agora: ${brl(purchaseBRL)} em compras fecham a diferença.`);
  }
  if (tier.next.benefits.length) parts.push(`No ${tier.next.name} você ganha ${list(tier.next.benefits.slice(0, 2).map((b) => b.toLowerCase()))}.`);
  if (expiring && expiring.inDays !== null)
    parts.push(`Atenção: ${n(expiring.points)} pts vencem em ${expiring.inDays} dias — se vencerem, a diferença sobe para ${n(expiring.gapIfExpired)}.`);

  return {
    balance: tier.balance,
    current,
    next: { name: tier.next.name, minPoints: tier.next.minPoints, benefits: tier.next.benefits },
    progressPct: tier.progressPct,
    gap,
    missions: set,
    missionsTotal,
    coversGap: covers,
    projected,
    urgentDays,
    quickWins,
    purchaseBRL,
    purchaseAfterMissionsBRL,
    expiring,
    summary: parts.join(" "),
    meta,
  };
}

/**
 * Resumo de 1–2 frases com os números reais de cada tool.
 * Vai junto no que o modelo recebe (campo "resumo"), então até modelos gratuitos fracos
 * respondem com dados corretos — e é o que o modo mock fala.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function narrate(tool: string, o: any): string {
  try {
    switch (tool) {
      case "get_balance": {
        let s = `Você tem ${n(o.balance)} pts, o que vale cerca de ${brlCents(o.valueBRL)} em prêmios. Neste mês você ganhou +${n(o.earnedThisMonth)}.`;
        if (o.expiring?.points && o.expiring.inDays !== null) s += ` Fique de olho: ${n(o.expiring.points)} pts vencem em ${o.expiring.inDays} dias.`;
        return s;
      }
      case "get_tier":
        return o.next
          ? `Você é ${o.current.name} com ${n(o.balance)} pts — faltam ${n(o.pointsToNext)} para o ${o.next.name} (${o.progressPct}% do caminho). Quer que eu monte um plano para chegar lá?`
          : `Você é ${o.current.name}, o nível máximo. Parabéns!`;
      case "level_up_plan":
        return o.summary;
      case "list_rewards": {
        const ok = o.items.filter((i: { canRedeem: boolean }) => i.canRedeem);
        const near = o.items
          .filter((i: { canRedeem: boolean; locked: boolean }) => !i.canRedeem && !i.locked)
          .sort((a: { missing: number }, b: { missing: number }) => a.missing - b.missing)[0];
        let s = ok.length
          ? `Com ${n(o.balance)} pts você já pode resgatar ${ok.length} prêmio${ok.length > 1 ? "s" : ""}, como ${q(ok[ok.length - 1].name)}.`
          : `Com ${n(o.balance)} pts ainda não dá para resgatar nenhum prêmio.`;
        if (near) s += ` O ${q(near.name)} está a ${n(near.missing)} pts.`;
        return s;
      }
      case "list_missions": {
        const open = o.items.filter((m: MissionItem) => !m.completed);
        if (!open.length) return "Você concluiu todas as missões ativas. Novas missões aparecem em breve!";
        const quick = [...open].sort((a: MissionItem, b: MissionItem) => a.target - a.progress - (b.target - b.progress) || b.points - a.points)[0];
        const left = quick.target - quick.progress;
        return `${open.length} missões ativas valem até +${n(o.potentialPoints)} pts. A mais rápida é ${q(quick.title)}: falta ${left} ${left === 1 ? "passo" : "passos"} para ganhar +${n(quick.points)}.`;
      }
      case "list_free_rewards": {
        const bits: string[] = [];
        if (!o.dailySpin.usedToday) bits.push("o giro diário da roleta");
        else if (o.dailySpin.extraSpins) bits.push(`${o.dailySpin.extraSpins} giro(s) extra`);
        if (!o.checkin.doneToday) bits.push(`o check-in de hoje (+${o.checkin.pointsPerDay}, sequência de ${o.checkin.streak} dias)`);
        const items = o.items.filter((i: { canRedeem: boolean }) => i.canRedeem).map((i: { name: string }) => i.name);
        if (items.length) bits.push(list(items.map((x: string) => q(x))));
        return bits.length
          ? `De graça hoje você tem ${list(bits)}.`
          : "Você já aproveitou tudo que era grátis hoje. Amanhã tem giro e check-in de novo!";
      }
      case "reward_gap":
        if (!o.reward) return "Não encontrei esse prêmio no catálogo.";
        if (o.gap <= 0) return `Você já tem pontos para ${q(o.reward.name)} — é só tocar em Resgatar.`;
        return o.missions.length
          ? `Faltam ${n(o.gap)} pts para ${q(o.reward.name)}. ${o.coversGap ? "Concluindo" : "Com"} ${list(o.missions.map((m: MissionItem) => q(m.title)))} você ${o.coversGap ? "fecha a diferença" : "chega mais perto"}.`
          : `Faltam ${n(o.gap)} pts para ${q(o.reward.name)}.`;
      case "get_history": {
        const last = o.items[0];
        return last
          ? `Seu último lançamento foi ${q(last.reason)} (${last.delta > 0 ? "+" : "−"}${n(Math.abs(last.delta))}). Aqui estão os 10 mais recentes.`
          : "Ainda não há lançamentos.";
      }
      case "list_games":
      case "spin_wheel":
      case "open_box":
      case "scratch_card": {
        const free = o.games.filter((g: { freeLeftToday: number }) => g.freeLeftToday > 0).map((g: { name: string }) => g.name);
        return free.length
          ? `Você tem jogada grátis hoje em ${list(free)}. Boa sorte!`
          : "As jogadas grátis de hoje já foram usadas — as próximas custam pontos.";
      }
    }
  } catch {}
  return "";
}
