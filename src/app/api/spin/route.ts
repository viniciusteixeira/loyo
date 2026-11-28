import { AppError, play } from "@/lib/games";
import { handleError, json, readBody } from "@/lib/http";
import { DEMO_USER_ID } from "@/lib/loyalty";

/** Giro diário (atalho para /api/play/wheel — mesmo limite de 1x/dia grátis). */
export async function POST(req: Request) {
  try {
    const { requestId } = await readBody<{ requestId: string }>(req);
    if (!requestId) throw new AppError("requestId é obrigatório");
    return json(await play(DEMO_USER_ID, "wheel", requestId));
  } catch (e) {
    return handleError(e);
  }
}
