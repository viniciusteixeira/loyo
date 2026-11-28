-- Loyo — schema + dados de demo (equivale a `npm run db:seed`)
-- Para colar no SQL Editor do Neon. ATENÇÃO: apaga e recria as tabelas do Loyo.
-- Não mexe nas tabelas do Neon Auth (schema neon_auth).
-- Tudo dentro de um único bloco DO, porque o SQL Editor do Neon só aceita 1 comando por execução.

do $loyo$
begin

drop table if exists user_perks, game_plays, prize_table, games, redemptions, points_ledger,
  user_missions, missions, rewards, tiers, users cascade;

-- ===================== SCHEMA =====================

create table users (
  id          text primary key,
  name        text not null,
  created_at  timestamptz not null default now()
);

create table tiers (
  name        text primary key,
  min_points  integer not null,
  multiplier  numeric(4,2) not null default 1,
  benefits    text[] not null default '{}'
);

create table rewards (
  id              text primary key,
  name            text not null,
  description     text not null default '',
  icon            text not null default 'gift',
  cost            integer not null,
  category        text not null,
  badge           text,
  is_free         boolean not null default false,
  available_from  date not null default current_date
);

create table missions (
  id      text primary key,
  title   text not null,
  icon    text not null default 'bag',
  points  integer not null,
  target  integer not null,
  ends_at timestamptz not null
);

create table user_missions (
  user_id      text not null references users(id),
  mission_id   text not null references missions(id),
  progress     integer not null default 0,
  completed_at timestamptz,
  primary key (user_id, mission_id)
);

create table points_ledger (
  id          bigserial primary key,
  user_id     text not null references users(id),
  delta       integer not null,
  reason      text not null,
  ref_id      text,
  note        text not null default '',
  expires_at  timestamptz,
  created_at  timestamptz not null default now()
);
create index points_ledger_user_idx on points_ledger (user_id, created_at desc);

create table redemptions (
  id          text primary key,
  user_id     text not null references users(id),
  reward_id   text not null references rewards(id),
  request_id  text not null,
  code        text not null,
  created_at  timestamptz not null default now(),
  unique (user_id, reward_id, request_id)
);

create table games (
  id          text primary key,
  kind        text not null,
  name        text not null,
  daily_free  integer not null default 1,
  extra_cost  integer not null default 0,
  sort        integer not null default 0
);

create table prize_table (
  id        serial primary key,
  game_id   text not null references games(id),
  prize     text not null,
  kind      text not null,
  points    integer not null default 0,
  symbol    text,
  weight    integer not null
);

create table game_plays (
  id          text primary key,
  user_id     text not null references users(id),
  game_id     text not null references games(id),
  request_id  text not null,
  prize_id    integer references prize_table(id),
  prize       text not null,
  points      integer not null default 0,
  cost        integer not null default 0,
  free        boolean not null default true,
  payload     jsonb not null default '{}',
  created_at  timestamptz not null default now(),
  unique (user_id, game_id, request_id)
);
create index game_plays_user_idx on game_plays (user_id, game_id, created_at desc);

create table user_perks (
  id          bigserial primary key,
  user_id     text not null references users(id),
  kind        text not null,
  label       text not null,
  code        text,
  expires_at  timestamptz,
  used_at     timestamptz,
  source      text,
  created_at  timestamptz not null default now()
);

-- ===================== DADOS =====================

insert into users (id, name, created_at) values ('u_ana', 'Ana', now() - interval '120 days');

insert into tiers (name, min_points, multiplier, benefits) values
  ('Bronze', 0,    1.00, array['1 pt a cada R$1', 'Ofertas da semana']),
  ('Prata',  1000, 1.25, array['1,25x pontos em compras', 'Cupom de aniversário', 'Giro diário na roleta']),
  ('Ouro',   3000, 1.50, array['1,5x pontos em compras', 'Frete grátis sempre', 'Suporte prioritário', 'Brinde de aniversário em dobro']);

insert into rewards (id, name, description, icon, cost, category, badge, is_free, available_from) values
  ('r_frete',   'Frete grátis',          'Em qualquer pedido',        'truck',   500,  'Compras',      'Popular',      false, current_date - 60),
  ('r_giros',   '10 giros na roleta',    'Use quando quiser',         'spins',   800,  'Jogos',        null,           false, current_date - 60),
  ('r_cupom20', 'Cupom R$20',            'Compras acima de R$100',    'coupon',  1200, 'Compras',      'Mais trocado', false, current_date - 60),
  ('r_cinema',  'Ingresso de cinema',    '2D, qualquer sessão',       'cinema',  2900, 'Experiências', 'Novo',         false, current_date - 10),
  ('r_frete1',  'Frete na 1ª compra',    'Válido uma vez',            'package', 0,    'Grátis',       'Grátis',       true,  current_date - 60),
  ('r_brinde',  'Brinde de aniversário', 'Libera no seu aniversário', 'gift',    0,    'Grátis',       'Grátis',       true,  current_date + 40);

insert into missions (id, title, icon, points, target, ends_at) values
  ('m_compras', 'Faça 3 compras na semana', 'bag',      300, 3, now() + interval '3 days'),
  ('m_avaliar', 'Avalie 2 produtos',        'review',   100, 2, now() + interval '10 days'),
  ('m_checkin', 'Check-in 7 dias seguidos', 'streak',   150, 7, now() + interval '9 days'),
  ('m_indicar', 'Indique um amigo',         'referral', 500, 1, now() + interval '30 days');

insert into user_missions (user_id, mission_id, progress) values
  ('u_ana', 'm_compras', 2),
  ('u_ana', 'm_avaliar', 1),
  ('u_ana', 'm_checkin', 5),
  ('u_ana', 'm_indicar', 0);

-- Ledger: +2.980 ganhos, -500 resgate => saldo 2.480 (Prata)
insert into points_ledger (user_id, delta, reason, ref_id, note, created_at, expires_at) values
  ('u_ana',  500, 'signup',   'signup',     'Bônus de boas-vindas',        now() - interval '80 days', now() + interval '285 days'),
  ('u_ana',  820, 'purchase', 'order_1012', 'Compra #1012',                now() - interval '60 days', now() + interval '305 days'),
  ('u_ana',  300, 'purchase', 'order_1023', 'Compra #1023',                now() - interval '45 days', now() + interval '12 days'),
  ('u_ana',  480, 'purchase', 'order_1031', 'Compra #1031',                now() - interval '30 days', now() + interval '335 days'),
  ('u_ana', -500, 'redeem',   'rd_seed_1',  'Resgate: Frete grátis',       now() - interval '25 days', null),
  ('u_ana',  300, 'mission',  'm_seed',     'Missão: Primeira avaliação',  now() - interval '20 days', now() + interval '345 days'),
  ('u_ana',  350, 'purchase', 'order_1047', 'Compra #1047',                now() - interval '10 days', now() + interval '355 days'),
  ('u_ana',  180, 'purchase', 'order_1052', 'Compra #1052',                now() - interval '3 days',  now() + interval '362 days');

-- Check-ins dos últimos 5 dias (+10 cada)
insert into points_ledger (user_id, delta, reason, ref_id, note, created_at, expires_at)
select 'u_ana', 10, 'checkin', 'checkin_' || to_char(now() - d * interval '1 day', 'YYYY-MM-DD'),
       'Check-in diário', now() - d * interval '1 day', now() + (365 - d) * interval '1 day'
from generate_series(5, 1, -1) as d;

insert into redemptions (id, user_id, reward_id, request_id, code, created_at)
values ('rd_seed_1', 'u_ana', 'r_frete', 'seed', 'FRETE-7K2Q', now() - interval '25 days');

-- Minigames
insert into games (id, kind, name, daily_free, extra_cost, sort) values
  ('wheel',         'wheel',   'Roleta da sorte', 1, 50,   1),
  ('box_common',    'box',     'Caixa Comum',     1, 150,  2),
  ('box_rare',      'box',     'Caixa Rara',      0, 300,  3),
  ('box_legendary', 'box',     'Caixa Lendária',  0, 1000, 4),
  ('scratch',       'scratch', 'Raspadinha',      1, 100,  5);

-- A ordem das linhas da roleta define a ordem das fatias
insert into prize_table (game_id, prize, kind, points, symbol, weight) values
  ('wheel', '10 pts',       'points', 10,  null, 25),
  ('wheel', '25 pts',       'points', 25,  null, 22),
  ('wheel', '50 pts',       'points', 50,  null, 18),
  ('wheel', '100 pts',      'points', 100, null, 12),
  ('wheel', '150 pts',      'points', 150, null, 8),
  ('wheel', '250 pts',      'points', 250, null, 4),
  ('wheel', '500 pts',      'points', 500, null, 1),
  ('wheel', 'Tente amanhã', 'none',   0,   null, 10);

insert into prize_table (game_id, prize, kind, points, symbol, weight) values
  ('scratch', '500 pts',           'points', 500, 'diamond', 2),
  ('scratch', '200 pts',           'points', 200, 'star',    6),
  ('scratch', '100 pts',           'points', 100, 'clover',  12),
  ('scratch', '30 pts',            'points', 30,  'cherry',  20),
  ('scratch', 'Não foi dessa vez', 'none',   0,   null,      60);

insert into prize_table (game_id, prize, kind, points, symbol, weight) values
  ('box_common', '20 pts',                  'points',     20, 'coins',  40),
  ('box_common', '50 pts',                  'points',     50, 'coins',  25),
  ('box_common', 'Cupom R$5',               'coupon',     0,  'coupon', 10),
  ('box_common', 'Frete grátis',            'shipping',   0,  'truck',  10),
  ('box_common', 'Giro extra na roleta',    'extra_spin', 0,  'spin',   12),
  ('box_common', 'Multiplicador 2x por 24h', 'multiplier', 0, 'bolt',   3);

insert into prize_table (game_id, prize, kind, points, symbol, weight) values
  ('box_rare', '150 pts',                  'points',     150, 'coins',  30),
  ('box_rare', '300 pts',                  'points',     300, 'coins',  25),
  ('box_rare', '600 pts',                  'points',     600, 'coins',  10),
  ('box_rare', 'Cupom R$20',               'coupon',     0,   'coupon', 12),
  ('box_rare', 'Frete grátis',             'shipping',   0,   'truck',  8),
  ('box_rare', 'Giro extra na roleta',     'extra_spin', 0,   'spin',   10),
  ('box_rare', 'Multiplicador 2x por 24h', 'multiplier', 0,   'bolt',   5);

insert into prize_table (game_id, prize, kind, points, symbol, weight) values
  ('box_legendary', '800 pts',                 'points',     800,  'coins',   25),
  ('box_legendary', '1.500 pts',               'points',     1500, 'diamond', 25),
  ('box_legendary', '3.000 pts',               'points',     3000, 'crown',   8),
  ('box_legendary', 'Cupom R$50',              'coupon',     0,    'coupon',  15),
  ('box_legendary', 'Multiplicador 2x por 24h', 'multiplier', 0,   'bolt',    15),
  ('box_legendary', 'Giro extra na roleta',    'extra_spin', 0,    'spin',    12);

end
$loyo$;

-- Conferência (rode DEPOIS, em outra execução): deve retornar saldo = 2480
-- select sum(delta)::int as saldo from points_ledger where user_id = 'u_ana';
