import type { MissionItem, QueryMeta } from "./types";

/** Plano para subir de nível (tool level_up_plan). Sem imports de servidor: usado pelo card. */
export type LevelUpPlan = {
  balance: number;
  current: { name: string; minPoints: number; multiplier: number };
  next: { name: string; minPoints: number; benefits: string[] } | null;
  progressPct: number;
  gap: number;
  /** menor conjunto de missões que fecha a diferença (ou todas, se nenhuma combinação fecha) */
  missions: MissionItem[];
  missionsTotal: number;
  coversGap: boolean;
  /** saldo projetado ao concluir as missões do plano */
  projected: number;
  /** prazo da missão mais urgente do plano */
  urgentDays: number | null;
  quickWins: { id: "checkin" | "spin"; label: string; points: number; upTo?: boolean }[];
  /** alternativa por compras: R$ necessários (1 pt por R$1 × multiplicador do nível) */
  purchaseBRL: number;
  /** o que falta em compras depois das missões (0 se as missões já fecham) */
  purchaseAfterMissionsBRL: number;
  expiring: { points: number; inDays: number | null; gapIfExpired: number } | null;
  summary: string;
  meta: QueryMeta;
};
