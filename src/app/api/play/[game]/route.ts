import { AppError, play } from "@/lib/games";
import { handleError, json, readBody } from "@/lib/http";
import { DEMO_USER_ID } from "@/lib/loyalty";

/** Sorteio no servidor ANTES da animação. Retorna { prize, points, newBalance, playId, ... }. */
export async function POST(req: Request, ctx: { params: Promise<{ game: string }> }) {
  try {
    const { game } = await ctx.params;
    const { requestId } = await readBody<{ requestId: string }>(req);
    if (!requestId) throw new AppError("requestId é obrigatório");
    return json(await play(DEMO_USER_ID, game, requestId));
  } catch (e) {
    return handleError(e);
  }
}
