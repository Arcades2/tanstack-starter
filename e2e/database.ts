import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import type { Tx } from "@/platform/db/database.server";

// biome-ignore lint/style/noProcessEnv: where the compose runs Postgres, read by tests only.
const url = new URL(process.env.NETLIFY_DB_URL ?? "");
url.pathname = "/app_e2e";

export const e2eDatabaseUrl = url.toString();

export async function inE2eTransaction<Result>(
  write: (tx: Tx) => Promise<Result>,
) {
  const pool = new pg.Pool({ connectionString: e2eDatabaseUrl });
  try {
    return await drizzle({ client: pool }).transaction(write);
  } finally {
    await pool.end();
  }
}
