import { connection } from "next/server";
import { getGames } from "@/lib/games";
import { handleError, json } from "@/lib/http";
import { DEMO_USER_ID } from "@/lib/loyalty";

export async function GET(req: Request) {
  await connection(); // sempre dinâmico (cacheComponents)
  try {
    const ids = new URL(req.url).searchParams.get("ids");
    return json(await getGames(DEMO_USER_ID, ids ? ids.split(",") : undefined));
  } catch (e) {
    return handleError(e);
  }
}
