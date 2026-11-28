import "server-only";
import { randomInt, randomUUID } from "node:crypto";
import { TODAY, withUserTx } from "./db";
import { AppError } from "./games";
import { CHECKIN_POINTS, checkinStatus, currentBalance, getReward } from "./loyalty";

export type RedeemResult = {
  redemptionId: string;
  rewardId: string;
  rewardName: string;
  icon: string;
  cost: number;
  code: string;
  newBalance: number;
  replayed: boolean;
};

function code(prefix: string) {
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const part = () => Array.from({ length: 4 }, () => abc[randomInt(abc.length)]).join("");
  return `${prefix}-${part()}-${part()}`;
}

/** Resgate: nunca passa pelo LLM. Idempotente por (user_id, reward_id, request_id). */
export async function redeem(userId: string, rewardId: string, requestId: string): Promise<RedeemResult> {
  return withUserTx(userId, async (t) => {
    const prev = await t.q<{ id: string; code: string }>(
      `select id, code from redemptions where user_id = $1 and reward_id = $2 and request_id = $3`,
      [userId, rewardId, requestId],
    );
    const reward = await getReward(t, userId, rewardId);
    if (!reward) throw new AppError("Prêmio não encontrado", 404, "not_found");
    if (prev[0])
      return {
        redemptionId: prev[0].id,
        rewardId,
        rewardName: reward.name,
        icon: reward.icon,
        cost: reward.cost,
        code: prev[0].code,
        newBalance: await currentBalance(t, userId),
        replayed: true,
      };

    if (reward.locked) throw new AppError(`Disponível a partir de ${reward.availableFrom}`, 409, "locked");
    if (reward.alreadyRedeemed) throw new AppError("Você já resgatou este item", 409, "already_redeemed");
    const balance = await currentBalance(t, userId);
    if (balance < reward.cost)
      throw new AppError(`Faltam ${reward.cost - balance} pts para este prêmio`, 402, "insufficient_balance");

    const id = `rd_${randomUUID().slice(0, 12)}`;
    const c = code(reward.category === "Experiências" ? "CINE" : "LOYO");
    await t.q(`insert into redemptions (id, user_id, reward_id, request_id, code) values ($1,$2,$3,$4,$5)`, [
      id,
      userId,
      rewardId,
      requestId,
      c,
    ]);
    if (reward.cost > 0)
      await t.q(`insert into points_ledger (user_id, delta, reason, ref_id, note) values ($1, $2, 'redeem', $3, $4)`, [
        userId,
        -reward.cost,
        id,
        `Resgate: ${reward.name}`,
      ]);
    return {
      redemptionId: id,
      rewardId,
      rewardName: reward.name,
      icon: reward.icon,
      cost: reward.cost,
      code: c,
      newBalance: balance - reward.cost,
      replayed: false,
    };
  });
}

export type CheckinResult = { points: number; streak: number; newBalance: number; missionBonus: number };

export async function checkin(userId: string): Promise<CheckinResult> {
  return withUserTx(userId, async (t) => {
    const before = await checkinStatus(t, userId);
    if (before.done_today) throw new AppError("Check-in de hoje já feito", 409, "already_done");
    await t.q(
      `insert into points_ledger (user_id, delta, reason, ref_id, note, expires_at)
       values ($1, $2, 'checkin', 'checkin_' || ${TODAY}, 'Check-in diário', now() + interval '12 months')`,
      [userId, CHECKIN_POINTS],
    );
    const { streak } = await checkinStatus(t, userId);
    // missão de check-in acompanha a sequência
    const m = await t.q<{ points: number; target: number; completed_at: Date | null }>(
      `update user_missions um set progress = least($2, m.target)
       from missions m
       where um.mission_id = m.id and um.user_id = $1 and m.id = 'm_checkin'
       returning m.points, m.target, um.completed_at`,
      [userId, streak],
    );
    let missionBonus = 0;
    if (m[0] && !m[0].completed_at && streak >= m[0].target) {
      missionBonus = m[0].points;
      await t.q(`update user_missions set completed_at = now() where user_id = $1 and mission_id = 'm_checkin'`, [userId]);
      await t.q(
        `insert into points_ledger (user_id, delta, reason, ref_id, note, expires_at)
         values ($1, $2, 'mission', 'm_checkin', 'Missão: Check-in 7 dias seguidos', now() + interval '12 months')`,
        [userId, missionBonus],
      );
    }
    return { points: CHECKIN_POINTS, streak, newBalance: await currentBalance(t, userId), missionBonus };
  });
}
