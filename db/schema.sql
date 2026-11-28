-- Loyo — schema (Postgres / Neon)
-- points_ledger é append-only: saldo = sum(delta)

create table if not exists users (
  id          text primary key,
  name        text not null,
  created_at  timestamptz not null default now()
);

create table if not exists tiers (
  name        text primary key,
  min_points  integer not null,
  multiplier  numeric(4,2) not null default 1,
  benefits    text[] not null default '{}'
);

create table if not exists rewards (
  id              text primary key,
  name            text not null,
  description     text not null default '',
  icon            text not null default 'gift',   -- chave da ilustração (ver src/components/art)
  cost            integer not null,
  category        text not null,
  badge           text,
  is_free         boolean not null default false,
  available_from  date not null default current_date
);

create table if not exists missions (
  id      text primary key,
  title   text not null,
  icon    text not null default 'bag',             -- chave da ilustração
  points  integer not null,
  target  integer not null,
  ends_at timestamptz not null
);

create table if not exists user_missions (
  user_id      text not null references users(id),
  mission_id   text not null references missions(id),
  progress     integer not null default 0,
  completed_at timestamptz,
  primary key (user_id, mission_id)
);

create table if not exists points_ledger (
  id          bigserial primary key,
  user_id     text not null references users(id),
  delta       integer not null,
  reason      text not null,               -- código: signup | purchase | redeem | mission | checkin | <game_id> | game_cost
  ref_id      text,
  note        text not null default '',    -- texto exibido no histórico
  expires_at  timestamptz,
  created_at  timestamptz not null default now()
);
create index if not exists points_ledger_user_idx on points_ledger (user_id, created_at desc);

create table if not exists redemptions (
  id          text primary key,
  user_id     text not null references users(id),
  reward_id   text not null references rewards(id),
  request_id  text not null,
  code        text not null,
  created_at  timestamptz not null default now(),
  unique (user_id, reward_id, request_id)
);

-- Minigames: ajuste chances e custos aqui, sem mexer em código
create table if not exists games (
  id          text primary key,           -- wheel | scratch | box_common | box_rare | box_legendary
  kind        text not null,              -- wheel | scratch | box
  name        text not null,
  daily_free  integer not null default 1, -- jogadas grátis por dia
  extra_cost  integer not null default 0, -- custo (pts) de cada jogada além das grátis
  sort        integer not null default 0
);

create table if not exists prize_table (
  id        serial primary key,
  game_id   text not null references games(id),
  prize     text not null,               -- rótulo exibido
  kind      text not null,               -- points | coupon | shipping | extra_spin | multiplier | none
  points    integer not null default 0,
  symbol    text,                        -- chave do ícone (coins | coupon | truck | spin | bolt | diamond | star | clover | cherry | crown)
  weight    integer not null             -- peso relativo do sorteio
);

create table if not exists game_plays (
  id          text primary key,           -- playId (ref_id no ledger)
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
create index if not exists game_plays_user_idx on game_plays (user_id, game_id, created_at desc);

-- Itens não-pontos ganhos em jogos (cupom, frete, giro extra, multiplicador)
create table if not exists user_perks (
  id          bigserial primary key,
  user_id     text not null references users(id),
  kind        text not null,               -- coupon | shipping | extra_spin | multiplier
  label       text not null,
  code        text,
  expires_at  timestamptz,
  used_at     timestamptz,
  source      text,
  created_at  timestamptz not null default now()
);
