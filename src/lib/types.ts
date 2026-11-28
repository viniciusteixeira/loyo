// Tipos compartilhados entre tools (server) e componentes (client). Sem imports de servidor aqui.

export type QueryMeta = { sql: string; ms: number; rows_read: number };
export type WithMeta<T> = T & { meta: QueryMeta };

export type Balance = WithMeta<{
  balance: number;
  earnedThisMonth: number;
  redeemedTotal: number;
  valueBRL: number;
  expiring: { points: number; inDays: number | null };
}>;

export type TierInfo = WithMeta<{
  balance: number;
  current: { name: string; minPoints: number; multiplier: number; benefits: string[] };
  next: { name: string; minPoints: number; multiplier: number; benefits: string[] } | null;
  progressPct: number;
  pointsToNext: number;
}>;

export type RewardItem = {
  id: string;
  name: string;
  description: string;
  /** chave da ilustração (ver src/components/art) */
  icon: string;
  cost: number;
  category: string;
  badge: string | null;
  isFree: boolean;
  availableFrom: string;
  locked: boolean;
  alreadyRedeemed: boolean;
  canRedeem: boolean;
  missing: number;
};
export type Rewards = WithMeta<{ balance: number; onlyAffordable: boolean; items: RewardItem[] }>;

export type MissionItem = {
  id: string;
  title: string;
  icon: string;
  points: number;
  target: number;
  progress: number;
  completed: boolean;
  endsAt: string;
  daysLeft: number;
};
export type Missions = WithMeta<{ items: MissionItem[]; potentialPoints: number }>;

export type FreeStuff = WithMeta<{
  dailySpin: { usedToday: boolean; extraSpins: number };
  checkin: { streak: number; doneToday: boolean; pointsPerDay: number };
  items: RewardItem[];
}>;

export type RewardGap = WithMeta<{
  reward: RewardItem | null;
  balance: number;
  gap: number;
  missions: MissionItem[];
  missionsTotal: number;
  coversGap: boolean;
}>;

export type HistoryEntry = { id: string; delta: number; reason: string; refId: string | null; createdAt: string };
export type History = WithMeta<{ items: HistoryEntry[] }>;

export type GameKind = "wheel" | "scratch" | "box";
export type GamePlayLite = { id: string; prize: string; points: number; cost: number; createdAt: string };
export type GameState = {
  id: string;
  kind: GameKind;
  name: string;
  dailyFree: number;
  extraCost: number;
  freeLeftToday: number;
  extraSpins: number;
  nextCost: number;
  history: GamePlayLite[];
  odds: { prize: string; symbol: string | null; pct: number }[];
};
export type GameInfo = WithMeta<{ balance: number; games: GameState[]; multiplierUntil: string | null }>;

export type PlayResult = {
  playId: string;
  gameId: string;
  prize: string;
  kind: string;
  points: number;
  cost: number;
  newBalance: number;
  multiplied: boolean;
  code: string | null;
  /** chave do ícone do prêmio (ver src/components/art) */
  symbol: string | null;
  /** roleta: índice da fatia sorteada */
  sliceIndex?: number;
  /** raspadinha: as 6 chaves de símbolo do cartão */
  grid?: string[];
  game: GameState;
};
