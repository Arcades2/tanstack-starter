import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";
import { e2eDatabaseUrl } from "./database";

// Recreates the e2e database and applies the migrations production runs,
// once per run. Tests never reset it: each one creates its own data with
// unique values and looks only at it.
// biome-ignore lint/style/noDefaultExport: Playwright loads globalSetup as the default export.
export default async function globalSetup() {
  const url = new URL(e2eDatabaseUrl);
  const database = url.pathname.slice(1);
  url.pathname = "/postgres";
  const client = new pg.Client({ connectionString: url.toString() });
  await client.connect();
  try {
    await client.query(`drop database if exists "${database}" with (force)`);
    await client.query(`create database "${database}"`);
  } finally {
    await client.end();
  }

  const pool = new pg.Pool({ connectionString: e2eDatabaseUrl });
  try {
    await migrate(drizzle({ client: pool }), {
      migrationsFolder: "netlify/database/migrations",
    });
  } finally {
    await pool.end();
  }
}
