import "./env";
import { readFileSync } from "node:fs";
import { pool } from "../src/lib/db";

async function main() {
  const sql = readFileSync(new URL("../db/schema.sql", import.meta.url), "utf8");
  await pool().query(sql);
  console.log("✓ schema aplicado");
  await pool().end();
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
