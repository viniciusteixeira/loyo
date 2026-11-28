import { checkin } from "@/lib/actions";
import { handleError, json } from "@/lib/http";
import { DEMO_USER_ID } from "@/lib/loyalty";

export async function POST() {
  try {
    return json(await checkin(DEMO_USER_ID));
  } catch (e) {
    return handleError(e);
  }
}
