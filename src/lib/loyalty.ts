import "server-only";
import { TODAY, TZ, Trace } from "./db";
import type {
  Balance,
  FreeStuff,
  History,
  MissionItem,
  Missions,
  RewardGap,
  RewardItem,
  Rewards,
  TierInfo,
} from "./types";

export const DEMO_USER_ID = "u_ana";
export const POINT_VALUE_BRL = 0.01;
export const CHECKIN_POINTS = 10;

const DAY_MS = 86_400_000;

export async function currentBalance(t: Trace, userId: string) {
  const r = await t.one<{ balance: number }>(
    `select coalesce(sum(delta), 0)::int as balance from points_ledger where user_id = $1`,
    [userId],
  );
  return r.balance;
}

// 1. get_balance
export async function getBalance(userId: string): Promise<Balance> {
  const t = new Trace();
  const r = await t.one<{
    balance: number;
    earned_month: number;
    redeemed: number;
    expiring: number;
    next_exp: Date | null;
  }>(
    `
    select
      coalesce(sum(delta), 0)::int as balance,
      coalesce(sum(delta) filter (
        where delta > 0 and created_at >= date_trunc('month', now() at time zone '${TZ}') at time zone '${TZ}'
      ), 0)::int as earned_month,
      coalesce(-sum(delta) filter (where reason = 'redeem'), 0)::int as redeemed,
      coalesce(sum(delta) filter (
        where delta > 0 and expires_at > now() and expires_at <= now() + interval '30 days'
      ), 0)::int as expiring,
      min(expires_at) filter (
        where delta > 0 and expires_at > now() and expires_at <= now() + interval '30 days'
      ) as next_exp
    from points_ledger
    where user_id = $1`,
    [userId],
  );
  return {
    balance: r.balance,
    earnedThisMonth: r.earned_month,
    redeemedTotal: r.redeemed,
    valueBRL: +(r.balance * POINT_VALUE_BRL).toFixed(2),
    expiring: {
      points: r.expiring,
      inDays: r.next_exp ? Math.ceil((new Date(r.next_exp).getTime() - Date.now()) / DAY_MS) : null,
    },
    meta: t.meta(),
  };
}

// 2. get_tier — nível pelo saldo atual
export async function getTier(userId: string): Promise<TierInfo> {
  const t = new Trace();
  const rows = await t.q<{ name: string; min_points: number; multiplier: string; benefits: string[]; balance: number }>(
    `
    with b as (select coalesce(sum(delta), 0)::int as balance from points_ledger where user_id = $1)
    select t.name, t.min_points, t.multiplier, t.benefits, b.balance
    from tiers t cross join b
    order by t.min_points`,
    [userId],
  );
  const balance = rows[0]?.balance ?? 0;
  const tiers = rows.map((r) => ({
    name: r.name,
    minPoints: r.min_points,
    multiplier: Number(r.multiplier),
    benefits: r.benefits,
  }));
  let idx = 0;
  tiers.forEach((tier, i) => {
    if (balance >= tier.minPoints) idx = i;
  });
  const current = tiers[idx];
  const next = tiers[idx + 1] ?? null;
  const progressPct = next
    ? Math.min(100, Math.round(((balance - current.minPoints) / (next.minPoints - current.minPoints)) * 100))
    : 100;
  return {
    balance,
    current,
    next,
    progressPct,
    pointsToNext: next ? Math.max(0, next.minPoints - balance) : 0,
    meta: t.meta(),
  };
}

const REWARDS_SQL = `
  with b as (select coalesce(sum(delta), 0)::int as balance from points_ledger where user_id = $1)
  select r.id, r.name, r.description, r.icon, r.cost, r.category, r.badge, r.is_free,
         to_char(r.available_from, 'YYYY-MM-DD') as available_from,
         r.available_from > ${TODAY} as locked,
         exists (select 1 from redemptions x where x.user_id = $1 and x.reward_id = r.id) as redeemed,
         b.balance
  from rewards r cross join b`;

type RewardRow = {
  id: string;
  name: string;
  description: string;
  icon: string;
  cost: number;
  category: string;
  badge: string | null;
  is_free: boolean;
  available_from: string;
  locked: boolean;
  redeemed: boolean;
  balance: number;
};

function toReward(r: RewardRow): RewardItem {
  const alreadyRedeemed = r.is_free && r.redeemed; // grátis: 1 por cliente
  return {
    id: r.id,
    name: r.name,
    description: r.description,
    icon: r.icon,
    cost: r.cost,
    category: r.category,
    badge: r.badge,
    isFree: r.is_free,
    availableFrom: r.available_from,
    locked: r.locked,
    alreadyRedeemed,
    canRedeem: !r.locked && !alreadyRedeemed && r.balance >= r.cost,
    missing: Math.max(0, r.cost - r.balance),
  };
}

// 3. list_rewards
export async function listRewards(userId: string, onlyAffordable = false): Promise<Rewards> {
  const t = new Trace();
  const rows = await t.q<RewardRow>(`${REWARDS_SQL}\n  where r.is_free = false\n  order by r.cost`, [userId]);
  let items = rows.map(toReward);
  if (onlyAffordable) items = items.filter((i) => i.canRedeem);
  return { balance: rows[0]?.balance ?? 0, onlyAffordable, items, meta: t.meta() };
}

export async function getReward(t: Trace, userId: string, rewardId: string) {
  const rows = await t.q<RewardRow>(`${REWARDS_SQL}\n  where r.id = $2`, [userId, rewardId]);
  return rows[0] ? toReward(rows[0]) : null;
}

const MISSIONS_SQL = `
  select m.id, m.title, m.icon, m.points, m.target, coalesce(um.progress, 0) as progress,
         um.completed_at is not null as completed, m.ends_at
  from missions m
  left join user_missions um on um.mission_id = m.id and um.user_id = $1
  where m.ends_at > now()
  order by completed, (m.target - coalesce(um.progress, 0)), m.points desc`;

function toMission(r: {
  id: string;
  title: string;
  icon: string;
  points: number;
  target: number;
  progress: number;
  completed: boolean;
  ends_at: Date;
}): MissionItem {
  return {
    id: r.id,
    title: r.title,
    icon: r.icon,
    points: r.points,
    target: r.target,
    progress: Math.min(r.progress, r.target),
    completed: r.completed,
    endsAt: new Date(r.ends_at).toISOString(),
    daysLeft: Math.max(0, Math.ceil((new Date(r.ends_at).getTime() - Date.now()) / DAY_MS)),
  };
}

// 4. list_missions
export async function listMissions(userId: string): Promise<Missions> {
  const t = new Trace();
  const items = (await t.q<Parameters<typeof toMission>[0]>(MISSIONS_SQL, [userId])).map(toMission);
  return {
    items,
    potentialPoints: items.filter((m) => !m.completed).reduce((a, m) => a + m.points, 0),
    meta: t.meta(),
  };
}

export async function checkinStatus(t: Trace, userId: string) {
  // dias consecutivos com check-in terminando hoje ou ontem
  return t.one<{ streak: number; done_today: boolean }>(
    `
    with days as (
      select distinct (created_at at time zone '${TZ}')::date as d
      from points_ledger where user_id = $1 and reason = 'checkin'
    ), anchor as (
      select case when exists (select 1 from days where d = ${TODAY}) then ${TODAY} else ${TODAY} - 1 end as a
    ), numbered as (
      select d, (select a from anchor) - d as gap,
             row_number() over (order by d desc) - 1 as rn
      from days where d <= (select a from anchor)
    )
    select coalesce(count(*) filter (where gap = rn), 0)::int as streak,
           exists (select 1 from days where d = ${TODAY}) as done_today
    from numbered`,
    [userId],
  );
}

// 5. list_free_rewards
export async function listFreeRewards(userId: string): Promise<FreeStuff> {
  const t = new Trace();
  const spin = await t.one<{ used: boolean; extra: number }>(
    `
    select exists (
             select 1 from game_plays
             where user_id = $1 and game_id = 'wheel' and free
               and (created_at at time zone '${TZ}')::date = ${TODAY}
           ) as used,
           (select count(*)::int from user_perks
             where user_id = $1 and kind = 'extra_spin' and used_at is null) as extra`,
    [userId],
  );
  const ci = await checkinStatus(t, userId);
  const rows = await t.q<RewardRow>(`${REWARDS_SQL}\n  where r.is_free\n  order by r.available_from`, [userId]);
  return {
    dailySpin: { usedToday: spin.used, extraSpins: spin.extra },
    checkin: { streak: ci.streak, doneToday: ci.done_today, pointsPerDay: CHECKIN_POINTS },
    items: rows.map(toReward),
    meta: t.meta(),
  };
}

// 6. reward_gap
export async function rewardGap(userId: string, rewardId: string): Promise<RewardGap> {
  const t = new Trace();
  const reward = await getReward(t, userId, rewardId);
  const balance = await currentBalance(t, userId);
  const all = (await t.q<Parameters<typeof toMission>[0]>(MISSIONS_SQL, [userId])).map(toMission);
  const gap = reward ? Math.max(0, reward.cost - balance) : 0;
  // guloso: missões mais perto de terminar primeiro, até cobrir o gap
  const picked: MissionItem[] = [];
  let sum = 0;
  for (const m of all.filter((m) => !m.completed)) {
    if (sum >= gap) break;
    picked.push(m);
    sum += m.points;
  }
  return { reward, balance, gap, missions: picked, missionsTotal: sum, coversGap: sum >= gap, meta: t.meta() };
}

// 7. get_history
export async function getHistory(userId: string, limit = 10): Promise<History> {
  const t = new Trace();
  const rows = await t.q<{ id: string; delta: number; note: string; reason: string; ref_id: string | null; created_at: Date }>(
    `
    select id, delta, reason, note, ref_id, created_at
    from points_ledger
    where user_id = $1
    order by created_at desc, id desc
    limit $2`,
    [userId, limit],
  );
  return {
    items: rows.map((r) => ({
      id: String(r.id),
      delta: r.delta,
      reason: r.note || r.reason,
      refId: r.ref_id,
      createdAt: new Date(r.created_at).toISOString(),
    })),
    meta: t.meta(),
  };
}

export async function listRewardIds(): Promise<{ id: string; name: string; cost: number }[]> {
  const t = new Trace();
  return t.q(`select id, name, cost from rewards order by cost`);
}
