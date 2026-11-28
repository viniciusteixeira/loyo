import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import { convertToModelMessages, createUIMessageStreamResponse, isStepCount, streamText, toUIMessageStream, type UIMessage } from "ai";
import { SYSTEM_PROMPT, loyaltyTools } from "@/lib/ai-tools";
import { DEMO_USER_ID } from "@/lib/loyalty";
import { mockModel } from "@/lib/mock-model";
import { programContext } from "@/lib/context";

export const maxDuration = 30;

function model() {
  if (process.env.LLM_MOCK === "1" || !process.env.OPENROUTER_API_KEY) return mockModel();
  const openrouter = createOpenRouter({ apiKey: process.env.OPENROUTER_API_KEY });
  return openrouter(process.env.OPENROUTER_MODEL || "openrouter/free");
}

export async function POST(req: Request) {
  // system/tools vindos do browser são ignorados: o servidor define prompt e tools
  const { messages } = (await req.json()) as { messages: UIMessage[] };
  const tools = loyaltyTools(DEMO_USER_ID);
  const context = await programContext(DEMO_USER_ID).catch(() => "");

  const result = streamText({
    abortSignal: req.signal,
    model: model(),
    instructions: context ? `${SYSTEM_PROMPT}\n\n${context}` : SYSTEM_PROMPT,
    messages: await convertToModelMessages(messages, { tools }),
    tools,
    stopWhen: isStepCount(4),
    onError: ({ error }) => console.error("[chat]", error),
  });

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({
      stream: result.stream,
      tools,
      sendReasoning: false,
      onError: (e) => (e instanceof Error ? e.message : "Erro ao falar com o modelo"),
    }),
  });
}
