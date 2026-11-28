import { Pool, type PoolClient, type QueryResultRow } from "pg";

declare global {
  var __loyoPool: Pool | undefined;
}

function makePool() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL não configurada");
  return new Pool({
    connectionString: url,
    max: 5,
    idleTimeoutMillis: 10_000,
    // Neon exige SSL; local não
    ssl: /localhost|127\.0\.0\.1/.test(url) ? undefined : { rejectUnauthorized: false },
  });
}

export function pool() {
  globalThis.__loyoPool ??= makePool();
  return globalThis.__loyoPool;
}

/** Métricas da(s) query(s) que alimentaram um componente — vai pro rodapé "Ver SQL". */
export type QueryMeta = { sql: string; ms: number; rows_read: number };

type Queryable = Pick<PoolClient, "query">;

/** Coleta as queries de uma tool/endpoint para devolver { sql, ms, rows_read } agregados. */
export class Trace {
  private items: QueryMeta[] = [];
  constructor(private db: Queryable = pool()) {}

  async q<T extends QueryResultRow>(sql: string, params: unknown[] = []): Promise<T[]> {
    const t0 = performance.now();
    const res = await this.db.query<T>(sql, params);
    const ms = performance.now() - t0;
    this.items.push({ sql: dedent(sql), ms, rows_read: res.rowCount ?? res.rows.length });
    return res.rows;
  }

  async one<T extends QueryResultRow>(sql: string, params: unknown[] = []): Promise<T> {
    const rows = await this.q<T>(sql, params);
    if (!rows[0]) throw new Error("query sem resultado");
    return rows[0];
  }

  meta(): QueryMeta {
    return {
      sql: this.items.map((i) => i.sql + ";").join("\n\n"),
      ms: Math.max(1, Math.round(this.items.reduce((a, i) => a + i.ms, 0))),
      rows_read: this.items.reduce((a, i) => a + i.rows_read, 0),
    };
  }
}

/** Transação com lock por usuário (serializa resgates/jogadas concorrentes do mesmo usuário). */
export async function withUserTx<T>(userId: string, fn: (t: Trace) => Promise<T>): Promise<T> {
  const client = await pool().connect();
  try {
    await client.query("begin");
    await client.query("select id from users where id = $1 for update", [userId]);
    const result = await fn(new Trace(client));
    await client.query("commit");
    return result;
  } catch (e) {
    await client.query("rollback").catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}

function dedent(s: string) {
  const lines = s.replace(/^\n+|\s+$/g, "").split("\n");
  const indent = Math.min(...lines.filter((l) => l.trim()).map((l) => l.match(/^ */)![0].length));
  return lines.map((l) => l.slice(indent)).join("\n");
}

export const TZ = "America/Sao_Paulo";
export const TODAY = `(now() at time zone '${TZ}')::date`;
