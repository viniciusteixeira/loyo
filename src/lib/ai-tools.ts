import "server-only";
import { tool } from "ai";
import { z } from "zod";
import { levelUpPlan, narrate } from "./advisor";
import { getGames } from "./games";
import {
  getBalance,
  getHistory,
  getTier,
  listFreeRewards,
  listMissions,
  listRewards,
  rewardGap,
} from "./loyalty";

/**
 * Tools que o LLM pode escolher. Todo dado vem do banco; o modelo recebe uma versão
 * enxuta (sem SQL/métricas) + um "resumo" pronto com os números reais, via toModelOutput.
 * O componente recebe o resultado completo.
 */
const forModel =
  (toolName: string) =>
  ({ output }: { output: unknown }) => {
    const rest = { ...((output ?? {}) as Record<string, unknown>) };
    delete rest.meta;
    const resumo = narrate(toolName, output);
    return { type: "json" as const, value: JSON.parse(JSON.stringify({ resumo, ...rest })) };
  };

export function loyaltyTools(userId: string) {
  return {
    get_balance: tool({
      description:
        "Saldo de pontos do cliente: saldo atual, ganhos no mês, total resgatado, valor em R$ e pontos a vencer.",
      inputSchema: z.object({}),
      execute: () => getBalance(userId),
      toModelOutput: forModel("get_balance"),
    }),
    get_tier: tool({
      description: "Nível atual do cliente (Bronze/Prata/Ouro), próximo nível, % de progresso e benefícios do próximo nível.",
      inputSchema: z.object({}),
      execute: () => getTier(userId),
      toModelOutput: forModel("get_tier"),
    }),
    level_up_plan: tool({
      description:
        "Plano para subir de nível: quantos pontos faltam para o próximo nível, a menor combinação de missões que fecha a diferença, ganhos rápidos de hoje, alternativa em compras e alerta de pontos a vencer. Use para 'como subo de nível', 'o que faço pra virar Ouro', 'quanto falta pro próximo nível e como chegar'.",
      inputSchema: z.object({}),
      execute: () => levelUpPlan(userId),
      toModelOutput: forModel("level_up_plan"),
    }),
    list_rewards: tool({
      description: "Catálogo de prêmios para trocar pontos, com flag canRedeem e quanto falta para cada um.",
      inputSchema: z.object({
        onlyAffordable: z.boolean().optional().describe("true para listar só o que o cliente já pode resgatar"),
      }),
      execute: ({ onlyAffordable }) => listRewards(userId, onlyAffordable ?? false),
      toModelOutput: forModel("list_rewards"),
    }),
    list_missions: tool({
      description: "Missões ativas para ganhar mais pontos, com progresso, prazo e pontos de cada uma.",
      inputSchema: z.object({}),
      execute: () => listMissions(userId),
      toModelOutput: forModel("list_missions"),
    }),
    list_free_rewards: tool({
      description: "O que é grátis hoje: giro diário da roleta, sequência de check-in e prêmios de 0 pontos.",
      inputSchema: z.object({}),
      execute: () => listFreeRewards(userId),
      toModelOutput: forModel("list_free_rewards"),
    }),
    reward_gap: tool({
      description:
        "Quanto falta para um prêmio específico e quais missões fecham essa diferença. Use quando o cliente perguntar quanto falta para X.",
      inputSchema: z.object({
        rewardId: z.string().describe("id do prêmio, ex.: r_cinema, r_cupom20, r_giros, r_frete"),
      }),
      execute: ({ rewardId }) => rewardGap(userId, rewardId),
      toModelOutput: forModel("reward_gap"),
    }),
    get_history: tool({
      description: "Extrato: últimos 10 lançamentos de pontos (ganhos e resgates).",
      inputSchema: z.object({}),
      execute: () => getHistory(userId),
      toModelOutput: forModel("get_history"),
    }),
    list_games: tool({
      description: "Lista os 3 minigames (roleta, caixa misteriosa, raspadinha) e as jogadas disponíveis hoje.",
      inputSchema: z.object({}),
      execute: () => getGames(userId),
      toModelOutput: forModel("list_games"),
    }),
    spin_wheel: tool({
      description: "Mostra a roleta da sorte para o cliente girar. O sorteio acontece quando ele toca em Girar.",
      inputSchema: z.object({}),
      execute: () => getGames(userId, ["wheel"]),
      toModelOutput: forModel("spin_wheel"),
    }),
    open_box: tool({
      description: "Mostra as caixas misteriosas (Comum grátis, Rara, Lendária) para o cliente abrir.",
      inputSchema: z.object({}),
      execute: () => getGames(userId, ["box"]),
      toModelOutput: forModel("open_box"),
    }),
    scratch_card: tool({
      description: "Mostra a raspadinha para o cliente raspar.",
      inputSchema: z.object({}),
      execute: () => getGames(userId, ["scratch"]),
      toModelOutput: forModel("scratch_card"),
    }),
  };
}

export type LoyaltyTools = ReturnType<typeof loyaltyTools>;
export type LoyaltyToolName = keyof LoyaltyTools;

export const SYSTEM_PROMPT = `Você é o assistente de pontos da Loyo. Sempre use uma tool para responder sobre pontos, nível, prêmios, missões ou jogos. Nunca invente valores.

Como responder (depois da tool):
- Responda em português do Brasil, em 1–3 frases curtas e diretas, como um consultor que quer ajudar o cliente a ganhar mais. Não use emojis.
- Toda tool devolve um campo "resumo" com os números corretos: use-o como base (pode reescrever com suas palavras, mas mantenha os números exatos).
- Sempre traga o número principal (ex.: "faltam 520 pts") e a próxima ação concreta (ex.: "conclua a missão X"). Não liste tudo de novo: o card mostra os detalhes.

Guia de escolha:
- saldo, "quantos pontos" → get_balance
- "em que nível estou", qual minha categoria → get_tier
- subir de nível, virar Ouro/Prata, "o que faço pra chegar no próximo nível", "quanto falta pro Ouro e como" → level_up_plan
- trocar, resgatar, catálogo → list_rewards
- ganhar mais pontos, missões, desafios → list_missions
- grátis, de graça, giro diário, check-in → list_free_rewards
- quanto falta para um prêmio específico, ou pedido para resgatar um prêmio específico → só reward_gap (o card já tem o botão Resgatar quando há saldo) (ids: r_frete, r_giros, r_cupom20, r_cinema, r_frete1, r_brinde)
- extrato, histórico → get_history
- jogar, jogos → list_games; roleta → spin_wheel; caixa/baú → open_box; raspadinha → scratch_card
Nunca resgate prêmios nem sorteie jogos: o cliente faz isso tocando nos botões dos cards.`;
