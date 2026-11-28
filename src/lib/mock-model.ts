import "server-only";
import { simulateReadableStream } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import type { LanguageModelV4StreamPart } from "@ai-sdk/provider";
import type { LoyaltyToolName } from "./ai-tools";

/**
 * LLM_MOCK=1 → modelo falso que escolhe a tool por palavra-chave.
 * Serve para testar a UI sem chave da OpenRouter (e como referência do fluxo tool → componente).
 */
const ROUTES: [RegExp, LoyaltyToolName, Record<string, unknown>, string][] = [
  [/quanto falta.*cinema|cinema/i, "reward_gap", { rewardId: "r_cinema" }, "Veja quanto falta para o cinema e como chegar lá."],
  [/subir|pr[óo]ximo n[íi]vel|virar (ouro|prata)|chegar (no|ao) (ouro|prata)|upar/i, "level_up_plan", {}, "Montei um plano para você subir de nível."],
  [/roleta|girar/i, "spin_wheel", {}, "Sua roleta está pronta, boa sorte!"],
  [/caixa|ba[úu]|box/i, "open_box", {}, "Escolha uma caixa para abrir."],
  [/raspa/i, "scratch_card", {}, "Raspe o cartão e veja se ganhou."],
  [/jog|game/i, "list_games", {}, "Aqui estão os jogos de hoje."],
  [/gr[áa]tis|de gra[çc]a|free/i, "list_free_rewards", {}, "Separei o que você pode pegar sem gastar pontos."],
  [/n[íi]vel|categoria|prata|ouro|bronze/i, "get_tier", {}, "Esse é o seu nível e quanto falta para o próximo."],
  [/trocar|resgat|pr[êe]mio|cat[áa]logo/i, "list_rewards", {}, "Estes são os prêmios disponíveis para você."],
  [/ganh|miss|desafio/i, "list_missions", {}, "Complete estas missões para ganhar mais pontos."],
  [/extrato|hist[óo]rico|lan[çc]amento/i, "get_history", {}, "Seus últimos lançamentos de pontos."],
  [/^\s*(sim|pode|bora|claro|monta|manda)\b/i, "level_up_plan", {}, "Montei um plano para você subir de nível."],
  [/ponto|saldo/i, "get_balance", {}, "Esse é o seu saldo atualizado."],
];

const usage = {
  inputTokens: { total: 0, noCache: 0, cacheRead: 0, cacheWrite: 0 },
  outputTokens: { total: 0, text: 0, reasoning: 0 },
};

type Prompt = { role: string; content: unknown }[];

/** resumo calculado pela tool (campo "resumo" do toModelOutput) */
function toolSummary(prompt: Prompt): string | null {
  const last = prompt[prompt.length - 1];
  if (last?.role !== "tool" || !Array.isArray(last.content)) return null;
  for (const part of last.content as { type: string; output?: { type: string; value?: { resumo?: string } } }[]) {
    const r = part.type === "tool-result" ? part.output?.value?.resumo : undefined;
    if (r) return r;
  }
  return null;
}

function lastUserText(prompt: Prompt) {
  for (let i = prompt.length - 1; i >= 0; i--) {
    const m = prompt[i];
    if (m.role !== "user") continue;
    if (typeof m.content === "string") return m.content;
    return (m.content as { type: string; text?: string }[])
      .filter((p) => p.type === "text")
      .map((p) => p.text)
      .join(" ");
  }
  return "";
}

export function mockModel() {
  return new MockLanguageModelV4({
    provider: "mock",
    modelId: "keyword-router",
    doStream: async ({ prompt }) => {
      const p = prompt as unknown as Prompt;
      const text = lastUserText(p);
      const route = ROUTES.find(([re]) => re.test(text));
      const afterTool = p[p.length - 1]?.role === "tool";

      const chunks: LanguageModelV4StreamPart[] = afterTool || !route
        ? [
            { type: "stream-start" as const, warnings: [] },
            { type: "text-start" as const, id: "t1" },
            {
              type: "text-delta" as const,
              id: "t1",
              delta: (afterTool && toolSummary(p)) || (route ? route[3] : "Posso te mostrar seus pontos, nível, prêmios, missões ou jogos. O que prefere?"),
            },
            { type: "text-end" as const, id: "t1" },
            { type: "finish" as const, usage, finishReason: { unified: "stop" as const, raw: "stop" } },
          ]
        : [
            { type: "stream-start" as const, warnings: [] },
            {
              type: "tool-call" as const,
              toolCallId: `call_${Date.now().toString(36)}`,
              toolName: route[1],
              input: JSON.stringify(route[2]),
            },
            { type: "finish" as const, usage, finishReason: { unified: "tool-calls" as const, raw: "tool_calls" } },
          ];
      return { stream: simulateReadableStream({ chunks, chunkDelayInMs: 40 }) };
    },
  });
}
