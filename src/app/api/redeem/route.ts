import { redeem } from "@/lib/actions";
import { AppError } from "@/lib/games";
import { handleError, json, readBody } from "@/lib/http";
import { DEMO_USER_ID } from "@/lib/loyalty";

/** Resgate direto do botão do card — nunca passa pelo LLM. */
export async function POST(req: Request) {
  try {
    const { rewardId, requestId } = await readBody<{ rewardId: string; requestId: string }>(req);
    if (!rewardId || !requestId) throw new AppError("rewardId e requestId são obrigatórios");
    return json(await redeem(DEMO_USER_ID, rewardId, requestId));
  } catch (e) {
    return handleError(e);
  }
}
