import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";
import type { TestProject } from "vitest/node";
import {
  databaseUrl,
  templateDatabase,
  workerDatabase,
} from "./test-databases";

// Migrates a template database with the SQL migrations production runs
// (never `push`), then clones it once per worker: cloning is a file copy,
// far faster than migrating each worker's database.
export async function setup(project: TestProject) {
  await recreate(templateDatabase);
  const pool = new pg.Pool({ connectionString: databaseUrl(templateDatabase) });
  try {
    await migrate(drizzle({ client: pool }), {
      migrationsFolder: "netlify/database/migrations",
    });
  } finally {
    await pool.end();
  }

  const poolIds = Array.from(
    { length: project.globalConfig.maxWorkers },
    (_, index) => index + 1,
  );
  await Promise.all(
    poolIds.map((poolId) => recreate(workerDatabase(poolId), templateDatabase)),
  );
}

async function recreate(database: string, template?: string) {
  const client = new pg.Client({ connectionString: databaseUrl("postgres") });
  await client.connect();
  try {
    await client.query(`drop database if exists "${database}" with (force)`);
    await client.query(
      template
        ? `create database "${database}" template "${template}"`
        : `create database "${database}"`,
    );
  } finally {
    await client.end();
  }
}
