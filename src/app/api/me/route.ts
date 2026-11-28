import { connection } from "next/server";
import { handleError, json } from "@/lib/http";
import { DEMO_USER_ID, getBalance } from "@/lib/loyalty";

export async function GET() {
  await connection(); // sempre dinâmico (cacheComponents)
  try {
    const b = await getBalance(DEMO_USER_ID);
    return json({ userId: DEMO_USER_ID, name: "Ana", balance: b.balance });
  } catch (e) {
    return handleError(e);
  }
}
