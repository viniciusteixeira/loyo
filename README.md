# Loyo — Loyalty Assistant com Generative UI

Chat em que o cliente pergunta sobre os pontos e o assistente responde com **componentes React** (cards, barras, carrossel e minigames) em vez de só texto.

**Stack (custo zero):** Next.js 16 (App Router, TS, Tailwind 4) · assistant-ui 0.15 (toolkit API) · Vercel AI SDK v7 · OpenRouter (modelos `:free`) · Postgres (Docker local / **Neon free** em produção).

> **Por que Postgres e não ClickHouse?** O ClickHouse Cloud não tem plano gratuito permanente (só um trial de 30 dias; depois, a partir de ~US$66/mês).
> O Neon tem plano grátis, integra com a Vercel em 1 clique (Marketplace) e as queries deste demo rodam em poucos ms.
> Toda a camada de dados está em `src/lib/db.ts` + `src/lib/loyalty.ts` + `src/lib/games.ts`, então dá para trocar de banco depois.

## Regra de ouro

- O LLM **só escolhe qual tool chamar**. Todo dado (saldo, nível, prêmios, missões e jogos) vem das tools, que consultam o banco.
- O **resgate nunca passa pelo LLM**: o botão "Resgatar" chama `POST /api/redeem` direto. É idempotente por `(user_id, reward_id, request_id)`.
- Os jogos são **sorteados no servidor antes da animação**. `POST /api/play/:game` devolve `{ prize, points, newBalance, playId, … }`, e a animação só revela o resultado.
- O modelo recebe uma versão enxuta do resultado (sem SQL) e um campo `resumo` com as frases já calculadas a partir dos números reais (`src/lib/advisor.ts`), via `toModelOutput`. Assim até um modelo gratuito fraco responde "faltam 520 pts, conclua X e Y" sem inventar números. O componente recebe tudo, inclusive `{ sql, ms, rows_read }` para o rodapé "Ver SQL".

## Rodando local

```bash
npm install
cp .env.example .env.local      # coloque sua OPENROUTER_API_KEY (ou LLM_MOCK=1)
docker compose up -d            # Postgres em localhost:5438
npm run db:seed                 # cria o schema + Ana com 2.480 pts (Prata)
npm run dev                     # http://localhost:3000
```

- `npm run db:migrate`: só aplica o schema (`db/schema.sql`).
- `npm run db:seed`: **recria tudo do zero**. Use também para "resetar a demo".
- `LLM_MOCK=1`: usa um modelo falso que roteia por palavra-chave, sem chamar a OpenRouter. Serve para testar a UI sem chave. Sem `OPENROUTER_API_KEY`, o mock também é usado automaticamente.
- `OPENROUTER_MODEL`: troque à vontade. O modelo precisa suportar *tool calling*. O padrão `openrouter/free` escolhe sozinho um modelo gratuito compatível. Alternativas: `nvidia/nemotron-3.5-lightning:free`, `google/gemma-4-31b-it:free`.

## Publicando grátis (Vercel + Neon)

1. Suba o repositório no GitHub e importe o projeto na Vercel.
2. Em **Storage → Marketplace → Neon**, crie um banco (plano Free) e conecte ao projeto. A Vercel cria a env `DATABASE_URL`.
3. Em **Settings → Environment Variables**, adicione `OPENROUTER_API_KEY` e `OPENROUTER_MODEL`.
4. Rode o seed uma vez apontando para o Neon. Use a connection string do painel:
   ```bash
   DATABASE_URL="postgres://…neon.tech/neondb?sslmode=require" npm run db:seed
   ```
5. Faça o redeploy. Pronto.

## Arquitetura

```
src/app/api/chat/route.ts      streamText + tools (AI SDK v7) → UI message stream
src/app/api/redeem             resgate direto (transação + lock por usuário)
src/app/api/play/[game]        sorteio no servidor (wheel | scratch | box_common | box_rare | box_legendary)
src/app/api/spin               giro diário = atalho de /api/play/wheel
src/app/api/checkin            check-in diário (+10 pts; atualiza a missão de 7 dias)
src/lib/ai-tools.ts            as 11 tools (Zod) + system prompt
src/lib/loyalty.ts | games.ts  queries; cada uma devolve { …dados, meta: { sql, ms, rows_read } }
src/components/toolkit.tsx     defineToolkit({ tool: { type: "backend", render } }) — 1 componente por tool
src/components/thread.tsx      chat (primitives do assistant-ui), chips, microfone pt-BR
```

**Tool UI:** foi usada a API atual do assistant-ui, que substitui o `makeAssistantToolUI`, hoje obsoleto. Um toolkit criado com `defineToolkit` é registrado via `AuiConfig({ tools: Tools({ toolkit }) })` no `AssistantRuntimeProvider`. As tools são `type: "backend"`: executam no `/api/chat` e o client só registra o `render`. O modo `"use generative"` exigiria o plugin `withAui`. Ele foi evitado de propósito, para que nenhum código de banco corra o risco de ir para o bundle do browser.

| Tool | Componente |
|---|---|
| `get_balance` | BalanceCard |
| `get_tier` | TierProgress |
| `level_up_plan` | LevelUpPlan: quanto falta, a menor combinação de missões que fecha a diferença, ganhos de hoje, alternativa em compras e alerta de pontos a vencer |
| `list_rewards({ onlyAffordable? })` | RewardsCarousel (Resgatar → `/api/redeem`) |
| `list_missions` | MissionList |
| `list_free_rewards` | FreeStuff (Girar agora · check-in · itens de 0 pts) |
| `reward_gap({ rewardId })` | RewardGap |
| `get_history` | HistoryTimeline |
| `list_games` | GamesList → abre o jogo inline |
| `spin_wheel` / `open_box` / `scratch_card` | WheelGame / BoxGame / ScratchGame (dentro do GameShell) |

## Ajustando os jogos sem mexer em código

Mude direto no banco:

- `games`: `daily_free` (jogadas grátis por dia) e `extra_cost` (pts por jogada extra).
- `prize_table`: `weight` (peso relativo do sorteio), `points`, `kind` (`points | coupon | shipping | extra_spin | multiplier | none`) e `symbol`.

A ordem das linhas da roleta (`id`) define a ordem das fatias.

```sql
update prize_table set weight = 5 where game_id = 'wheel' and prize = '500 pts';
update games set extra_cost = 30 where id = 'wheel';
```

## Teste manual

1. **"Quantos pontos tenho?"**: BalanceCard com 2.480 pts, R$ 24,80 e o alerta "300 pts vencem em 12 dias".
2. **"O que posso fazer pra subir de nível?"**: plano com Indique um amigo (+500) e Avalie 2 produtos (+100), chegando a 3.080 pts, mais o alerta de vencimento.
3. **"Em que nível estou?"**: TierProgress mostra Prata, 74% e "faltam 520 para Ouro".
4. **"O que posso trocar?"**: carrossel em que Frete, Giros e Cupom têm "Resgatar" e o Cinema mostra "Faltam 420 pts".
5. **"Como ganho mais pontos?"**: 4 missões com progresso e prazo.
6. **"Tem algo grátis?"**: giro diário, check-in (5 dias 🔥), Frete na 1ª compra (Pegar grátis) e Brinde de aniversário (🔒).
7. **Resgate de ponta a ponta**: em "Trocar", toque em Resgatar no Frete grátis. O card de sucesso mostra o código, sai confete e o saldo do header cai para 1.980. Depois, "ver extrato" mostra "Resgate: Frete grátis −500".
8. **Jogos**: no chip "Jogos", abra a Roleta e gire. A roda para na fatia sorteada e o saldo atualiza. Na segunda vez, a jogada custa 50 pts.
