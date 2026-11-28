import "server-only";
import { TZ, Trace } from "./db";
import { CHECKIN_POINTS, POINT_VALUE_BRL } from "./loyalty";

/**
 * Contexto extra para o LLM, montado a cada mensagem a partir do banco:
 * quem é o cliente, data de hoje, regulamento (níveis, vencimento, check-in, jogos) e catálogo.
 * Saldo, progresso e afins NÃO entram aqui — esses continuam vindo só das tools.
 */
export async function programContext(userId: string): Promise<string> {
  const t = new Trace();
  const [user] = await t.q<{ name: string }>(`select name from users where id = $1`, [userId]);
  const tiers = await t.q<{ name: string; min_points: number; multiplier: string; benefits: string[] }>(
    `select name, min_points, multiplier, benefits from tiers order by min_points`,
  );
  const rewards = await t.q<{ id: string; name: string; cost: number; is_free: boolean }>(
    `select id, name, cost, is_free from rewards order by cost`,
  );
  const games = await t.q<{ id: string; name: string; daily_free: number; extra_cost: number }>(
    `select id, name, daily_free, extra_cost from games order by sort`,
  );

  const today = new Date().toLocaleDateString("pt-BR", {
    timeZone: TZ,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const n = (v: number) => v.toLocaleString("pt-BR");
  const mult = (m: string) => Number(m).toLocaleString("pt-BR");

  return `## Contexto
- Cliente: ${user?.name ?? "cliente"} (trate pelo primeiro nome, sem formalidade excessiva).
- Hoje: ${today} (horário de Brasília).

## Regulamento do programa Loyo (use para dúvidas de "como funciona"; pode responder sem tool)
- Cada ponto vale R$ ${POINT_VALUE_BRL.toFixed(2).replace(".", ",")} em prêmios. Compras rendem 1 pt por R$1, multiplicado pelo nível.
- O nível é definido pelo saldo atual:
${tiers.map((t) => `  - ${t.name}: a partir de ${n(t.min_points)} pts, ${mult(t.multiplier)}x pontos — ${t.benefits.join("; ")}`).join("\n")}
- Os pontos vencem 12 meses depois de ganhos. Resgates não devolvem pontos.
- Check-in diário: +${CHECKIN_POINTS} pts por dia; 7 dias seguidos concluem a missão de check-in (bônus).
- Missões dão pontos ao serem concluídas e têm prazo.
- Itens grátis (0 pts) podem ser resgatados 1 vez por cliente; alguns só liberam numa data.
- Jogos (resultado sorteado pelo sistema, não pelo assistente):
${games.map((g) => `  - ${g.name}: ${g.daily_free ? `${g.daily_free} grátis por dia, depois` : "cada jogada"} ${n(g.extra_cost)} pts`).join("\n")}
  - Prêmios possíveis: pontos, cupons, frete grátis, giro extra na roleta e multiplicador 2x por 24h (dobra os pontos ganhos nos jogos).

## Catálogo (ids para reward_gap)
${rewards.map((r) => `- ${r.id}: ${r.name} — ${r.is_free ? "grátis" : `${n(r.cost)} pts`}`).join("\n")}

## Limites
- Assunto: só o programa de pontos da Loyo. Fora disso, diga em 1 frase que só ajuda com pontos e sugira algo (ex.: ver saldo ou jogos).
- Você não resgata, não sorteia, não transfere, não estorna nem altera pontos: o cliente usa os botões dos cards. Se pedirem para resgatar, mostre o catálogo (list_rewards) ou o prêmio (reward_gap).
- Se pedirem algo que o programa não tem (ex.: transferir pontos, converter em dinheiro), diga que não é possível no Loyo.
- Pode combinar até 2 tools quando a pergunta pedir (ex.: "quanto falta pro cinema e como ganho mais" → reward_gap).`;
}
