import "server-only";
import { randomInt, randomUUID } from "node:crypto";
import { TODAY, TZ, Trace, withUserTx } from "./db";
import { currentBalance } from "./loyalty";
import type { GameInfo, GameKind, GameState, PlayResult } from "./types";

export class AppError extends Error {
  constructor(
    message: string,
    public status = 400,
    public code = "bad_request",
  ) {
    super(message);
  }
}

type GameRow = { id: string; kind: GameKind; name: string; daily_free: number; extra_cost: number };
type PrizeRow = { id: number; game_id: string; prize: string; kind: string; points: number; symbol: string | null; weight: number };

async function loadState(t: Trace, userId: string, filter?: string[]) {
  const games = await t.q<GameRow & { free_today: number }>(
    `
    select g.id, g.kind, g.name, g.daily_free, g.extra_cost,
           (select count(*)::int from game_plays p
             where p.user_id = $1 and p.game_id = g.id and p.free
               and (p.created_at at time zone '${TZ}')::date = ${TODAY}) as free_today
    from games g
    where $2::text[] is null or g.id = any($2) or g.kind = any($2)
    order by g.sort`,
    [userId, filter ?? null],
  );
  const ids = games.map((g) => g.id);
  const prizes = await t.q<PrizeRow>(`select * from prize_table where game_id = any($1) order by id`, [ids]);
  const plays = await t.q<{ id: string; game_id: string; prize: string; points: number; cost: number; created_at: Date }>(
    `
    select id, game_id, prize, points, cost, created_at from (
      select p.*, row_number() over (partition by game_id order by created_at desc) as rn
      from game_plays p where p.user_id = $1 and p.game_id = any($2)
    ) x where rn <= 5
    order by created_at desc`,
    [userId, ids],
  );
  const perks = await t.one<{ extra_spins: number; mult_until: Date | null }>(
    `
    select (select count(*)::int from user_perks where user_id = $1 and kind = 'extra_spin' and used_at is null) as extra_spins,
           (select max(expires_at) from user_perks where user_id = $1 and kind = 'multiplier' and expires_at > now()) as mult_until`,
    [userId],
  );

  const states: GameState[] = games.map((g) => {
    const gp = prizes.filter((p) => p.game_id === g.id);
    const total = gp.reduce((a, p) => a + p.weight, 0) || 1;
    const freeLeftToday = Math.max(0, g.daily_free - g.free_today);
    const extraSpins = g.kind === "wheel" ? perks.extra_spins : 0;
    return {
      id: g.id,
      kind: g.kind,
      name: g.name,
      dailyFree: g.daily_free,
      extraCost: g.extra_cost,
      freeLeftToday,
      extraSpins,
      nextCost: freeLeftToday > 0 || extraSpins > 0 ? 0 : g.extra_cost,
      history: plays
        .filter((p) => p.game_id === g.id)
        .map((p) => ({ id: p.id, prize: p.prize, points: p.points, cost: p.cost, createdAt: new Date(p.created_at).toISOString() })),
      odds: gp.map((p) => ({ prize: p.prize, symbol: p.symbol, pct: Math.round((p.weight / total) * 1000) / 10 })),
    };
  });
  return { states, prizes, perks };
}

export async function getGames(userId: string, filter?: string[]): Promise<GameInfo> {
  const t = new Trace();
  const { states, perks } = await loadState(t, userId, filter);
  const balance = await currentBalance(t, userId);
  return {
    balance,
    games: states,
    multiplierUntil: perks.mult_until ? new Date(perks.mult_until).toISOString() : null,
    meta: t.meta(),
  };
}

function weightedPick<T extends { weight: number }>(items: T[]): T {
  const total = items.reduce((a, i) => a + i.weight, 0);
  let r = randomInt(total);
  for (const i of items) {
    if (r < i.weight) return i;
    r -= i.weight;
  }
  return items[items.length - 1];
}

/** Chaves dos ícones da raspadinha (ver src/components/art). */
const SCRATCH_SYMBOLS = ["diamond", "star", "clover", "cherry", "bell", "lemon"];

function shuffle<T>(a: T[]) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** 6 símbolos: se ganhou, exatamente 3 iguais ao símbolo do prêmio; se perdeu, nenhum símbolo 3x. */
function scratchGrid(winSymbol: string | null) {
  const pool = SCRATCH_SYMBOLS.filter((s) => s !== winSymbol);
  const grid: string[] = [];
  if (winSymbol) {
    grid.push(winSymbol, winSymbol, winSymbol);
    const others = shuffle([...pool]);
    grid.push(others[0], others[0], others[1]); // no máx. 2 de outro símbolo
  } else {
    const s = shuffle([...pool]);
    grid.push(s[0], s[0], s[1], s[1], s[2], s[3]);
  }
  return shuffle(grid);
}

function makeCode(prefix: string) {
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const part = () => Array.from({ length: 4 }, () => abc[randomInt(abc.length)]).join("");
  return `${prefix}-${part()}-${part()}`;
}

export async function play(userId: string, gameId: string, requestId: string): Promise<PlayResult> {
  return withUserTx(userId, async (t) => {
    // idempotência: mesmo request_id devolve a mesma jogada
    const existing = await t.q<{ payload: PlayResult }>(
      `select payload from game_plays where user_id = $1 and game_id = $2 and request_id = $3`,
      [userId, gameId, requestId],
    );
    if (existing[0]) return existing[0].payload;

    const { states, prizes, perks } = await loadState(t, userId, [gameId]);
    const game = states.find((g) => g.id === gameId);
    if (!game) throw new AppError("Jogo não encontrado", 404, "not_found");

    const free = game.freeLeftToday > 0;
    const usePerk = !free && game.extraSpins > 0;
    const cost = free || usePerk ? 0 : game.extraCost;
    const balance = await currentBalance(t, userId);
    if (cost > balance)
      throw new AppError(`Saldo insuficiente: a jogada custa ${cost} pts e você tem ${balance}.`, 402, "insufficient_balance");

    const gamePrizes = prizes.filter((p) => p.game_id === gameId);
    const prize = weightedPick(gamePrizes);
    const multiplied = prize.kind === "points" && !!perks.mult_until;
    const points = prize.points * (multiplied ? 2 : 1);
    const playId = `gp_${randomUUID().slice(0, 12)}`;

    if (usePerk)
      await t.q(
        `update user_perks set used_at = now()
         where id = (select id from user_perks where user_id = $1 and kind = 'extra_spin' and used_at is null order by id limit 1)`,
        [userId],
      );
    if (cost > 0)
      await t.q(
        `insert into points_ledger (user_id, delta, reason, ref_id, note) values ($1, $2, 'game_cost', $3, $4)`,
        [userId, -cost, playId, `Jogada extra: ${game.name}`],
      );
    if (points > 0)
      await t.q(
        `insert into points_ledger (user_id, delta, reason, ref_id, note, expires_at)
         values ($1, $2, $3, $4, $5, now() + interval '12 months')`,
        [userId, points, gameId, playId, `${game.name}: ${prize.prize}${multiplied ? " (2x)" : ""}`],
      );

    let code: string | null = null;
    if (prize.kind === "coupon" || prize.kind === "shipping") {
      code = makeCode(prize.kind === "coupon" ? "CUPOM" : "FRETE");
      await t.q(
        `insert into user_perks (user_id, kind, label, code, expires_at, source) values ($1,$2,$3,$4, now() + interval '30 days', $5)`,
        [userId, prize.kind, prize.prize, code, playId],
      );
    } else if (prize.kind === "extra_spin") {
      await t.q(`insert into user_perks (user_id, kind, label, source) values ($1,'extra_spin',$2,$3)`, [userId, prize.prize, playId]);
    } else if (prize.kind === "multiplier") {
      await t.q(
        `insert into user_perks (user_id, kind, label, expires_at, source) values ($1,'multiplier',$2, now() + interval '24 hours', $3)`,
        [userId, prize.prize, playId],
      );
    }

    const newBalance = balance - cost + points;
    const result: PlayResult = {
      playId,
      gameId,
      prize: prize.kind === "points" ? `+${points} pts` : prize.prize,
      kind: prize.kind,
      points,
      cost,
      newBalance,
      multiplied,
      code,
      symbol: prize.symbol,
      game, // estado atualizado abaixo
    };
    if (game.kind === "wheel") result.sliceIndex = gamePrizes.findIndex((p) => p.id === prize.id);
    if (game.kind === "scratch") result.grid = scratchGrid(prize.kind === "none" ? null : prize.symbol);

    await t.q(
      `insert into game_plays (id, user_id, game_id, request_id, prize_id, prize, points, cost, free, payload)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,'{}')`,
      [playId, userId, gameId, requestId, prize.id, result.prize, points, cost, free],
    );
    result.game = (await loadState(t, userId, [gameId])).states[0];
    await t.q(`update game_plays set payload = $2 where id = $1`, [playId, JSON.stringify(result)]);
    return result;
  });
}
