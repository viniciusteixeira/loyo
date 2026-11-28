import "server-only";
import { AppError } from "./games";

export function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "cache-control": "no-store" } });
}

export function handleError(e: unknown) {
  if (e instanceof AppError) return json({ error: e.message, code: e.code }, e.status);
  console.error(e);
  return json({ error: "Erro interno. Tente de novo.", code: "internal" }, 500);
}

export async function readBody<T>(req: Request): Promise<Partial<T>> {
  try {
    return (await req.json()) as Partial<T>;
  } catch {
    return {};
  }
}
