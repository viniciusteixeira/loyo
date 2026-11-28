import "./env";
import { readFileSync } from "node:fs";
import { pool } from "../src/lib/db";

const DAY = 86_400_000;
const ago = (d: number) => new Date(Date.now() - d * DAY);
const ahead = (d: number) => new Date(Date.now() + d * DAY);
const isoDate = (d: Date) => d.toISOString().slice(0, 10);

async function main() {
  const db = pool();
  await db.query(`drop table if exists user_perks, game_plays, prize_table, games, redemptions, points_ledger,
    user_missions, missions, rewards, tiers, users cascade`);
  await db.query(readFileSync(new URL("../db/schema.sql", import.meta.url), "utf8"));

  await db.query(`insert into users (id, name, created_at) values ('u_ana', 'Ana', $1)`, [ago(120)]);

  await db.query(
    `insert into tiers (name, min_points, multiplier, benefits) values
     ('Bronze', 0,    1.00, $1), ('Prata', 1000, 1.25, $2), ('Ouro', 3000, 1.50, $3)`,
    [
      ["1 pt a cada R$1", "Ofertas da semana"],
      ["1,25x pontos em compras", "Cupom de aniversário", "Giro diário na roleta"],
      ["1,5x pontos em compras", "Frete grátis sempre", "Suporte prioritário", "Brinde de aniversário em dobro"],
    ],
  );

  const rewards: [string, string, string, string, number, string, string | null, boolean, Date][] = [
    ["r_frete", "Frete grátis", "Em qualquer pedido", "truck", 500, "Compras", "Popular", false, ago(60)],
    ["r_giros", "10 giros na roleta", "Use quando quiser", "spins", 800, "Jogos", null, false, ago(60)],
    ["r_cupom20", "Cupom R$20", "Compras acima de R$100", "coupon", 1200, "Compras", "Mais trocado", false, ago(60)],
    ["r_cinema", "Ingresso de cinema", "2D, qualquer sessão", "cinema", 2900, "Experiências", "Novo", false, ago(10)],
    ["r_frete1", "Frete na 1ª compra", "Válido uma vez", "package", 0, "Grátis", "Grátis", true, ago(60)],
    ["r_brinde", "Brinde de aniversário", "Libera no seu aniversário", "gift", 0, "Grátis", "Grátis", true, ahead(40)],
  ];
  for (const r of rewards)
    await db.query(
      `insert into rewards (id, name, description, icon, cost, category, badge, is_free, available_from)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [...r.slice(0, 8), isoDate(r[8])],
    );

  const missions: [string, string, string, number, number, number, number][] = [
    // id, title, icon, points, target, progress, termina em (dias)
    ["m_compras", "Faça 3 compras na semana", "bag", 300, 3, 2, 3],
    ["m_avaliar", "Avalie 2 produtos", "review", 100, 2, 1, 10],
    ["m_checkin", "Check-in 7 dias seguidos", "streak", 150, 7, 5, 9],
    ["m_indicar", "Indique um amigo", "referral", 500, 1, 0, 30],
  ];
  for (const [id, title, icon, points, target, progress, days] of missions) {
    await db.query(`insert into missions values ($1,$2,$3,$4,$5,$6)`, [id, title, icon, points, target, ahead(days)]);
    await db.query(`insert into user_missions (user_id, mission_id, progress) values ('u_ana',$1,$2)`, [id, progress]);
  }

  // Ledger: +2.980 ganhos, -500 resgate => saldo 2.480 (Prata)
  const ledger: [number, string, string, string, Date, Date | null][] = [
    [500, "signup", "signup", "Bônus de boas-vindas", ago(80), ahead(285)],
    [820, "purchase", "order_1012", "Compra #1012", ago(60), ahead(305)],
    [300, "purchase", "order_1023", "Compra #1023", ago(45), ahead(12)], // 300 pts vencendo em 12 dias
    [480, "purchase", "order_1031", "Compra #1031", ago(30), ahead(335)],
    [-500, "redeem", "rd_seed_1", "Resgate: Frete grátis", ago(25), null],
    [300, "mission", "m_seed", "Missão: Primeira avaliação", ago(20), ahead(345)],
    [350, "purchase", "order_1047", "Compra #1047", ago(10), ahead(355)],
    [180, "purchase", "order_1052", "Compra #1052", ago(3), ahead(362)],
  ];
  for (let d = 5; d >= 1; d--)
    ledger.push([10, "checkin", `checkin_${isoDate(ago(d))}`, "Check-in diário", ago(d), ahead(365 - d)]);
  for (const [delta, reason, ref, note, at, exp] of ledger)
    await db.query(
      `insert into points_ledger (user_id, delta, reason, ref_id, note, created_at, expires_at)
       values ('u_ana',$1,$2,$3,$4,$5,$6)`,
      [delta, reason, ref, note, at, exp],
    );
  await db.query(
    `insert into redemptions (id, user_id, reward_id, request_id, code, created_at)
     values ('rd_seed_1','u_ana','r_frete','seed','FRETE-7K2Q',$1)`,
    [ago(25)],
  );

  // Minigames
  await db.query(`insert into games (id, kind, name, daily_free, extra_cost, sort) values
    ('wheel','wheel','Roleta da sorte',1,50,1),
    ('box_common','box','Caixa Comum',1,150,2),
    ('box_rare','box','Caixa Rara',0,300,3),
    ('box_legendary','box','Caixa Lendária',0,1000,4),
    ('scratch','scratch','Raspadinha',1,100,5)`);

  type P = [string, string, number, string | null, number];
  const prizes: Record<string, P[]> = {
    // ordem da roleta = ordem das fatias
    wheel: [
      ["10 pts", "points", 10, null, 25], ["25 pts", "points", 25, null, 22], ["50 pts", "points", 50, null, 18],
      ["100 pts", "points", 100, null, 12], ["150 pts", "points", 150, null, 8], ["250 pts", "points", 250, null, 4],
      ["500 pts", "points", 500, null, 1], ["Tente amanhã", "none", 0, null, 10],
    ],
    scratch: [
      ["500 pts", "points", 500, "diamond", 2], ["200 pts", "points", 200, "star", 6], ["100 pts", "points", 100, "clover", 12],
      ["30 pts", "points", 30, "cherry", 20], ["Não foi dessa vez", "none", 0, null, 60],
    ],
    box_common: [
      ["20 pts", "points", 20, "coins", 40], ["50 pts", "points", 50, "coins", 25], ["Cupom R$5", "coupon", 0, "coupon", 10],
      ["Frete grátis", "shipping", 0, "truck", 10], ["Giro extra na roleta", "extra_spin", 0, "spin", 12],
      ["Multiplicador 2x por 24h", "multiplier", 0, "bolt", 3],
    ],
    box_rare: [
      ["150 pts", "points", 150, "coins", 30], ["300 pts", "points", 300, "coins", 25], ["600 pts", "points", 600, "coins", 10],
      ["Cupom R$20", "coupon", 0, "coupon", 12], ["Frete grátis", "shipping", 0, "truck", 8],
      ["Giro extra na roleta", "extra_spin", 0, "spin", 10], ["Multiplicador 2x por 24h", "multiplier", 0, "bolt", 5],
    ],
    box_legendary: [
      ["800 pts", "points", 800, "coins", 25], ["1.500 pts", "points", 1500, "diamond", 25], ["3.000 pts", "points", 3000, "crown", 8],
      ["Cupom R$50", "coupon", 0, "coupon", 15], ["Multiplicador 2x por 24h", "multiplier", 0, "bolt", 15],
      ["Giro extra na roleta", "extra_spin", 0, "spin", 12],
    ],
  };
  for (const [game, rows] of Object.entries(prizes))
    for (const p of rows)
      await db.query(`insert into prize_table (game_id, prize, kind, points, symbol, weight) values ($1,$2,$3,$4,$5,$6)`, [game, ...p]);

  const { rows } = await db.query(`select sum(delta)::int as saldo from points_ledger where user_id = 'u_ana'`);
  console.log(`seed ok — Ana com ${rows[0].saldo} pts`);
  await db.end();
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
