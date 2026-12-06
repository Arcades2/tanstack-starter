import { neon, Pool } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/netlify-db";
import type { PgAsyncDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import pg from "pg";

export type DatabaseDriver = "server" | "serverless";

// One adapter everywhere: Neon over HTTP for queries and over WebSocket for
// transactions in production ("serverless"), node-postgres against the
// compose Postgres locally and in tests ("server").
export function createDatabase(
  connectionString: string,
  driver: DatabaseDriver,
): Db {
  if (driver === "server") {
    const pool = new pg.Pool({ connectionString });
    return drizzle({ client: { driver, pool, connectionString } });
  }
  return drizzle({
    client: {
      driver,
      httpClient: neon(connectionString),
      pool: new Pool({ connectionString }),
      connectionString,
    },
  });
}

// Both drivers' databases, through the API they share: one Db and one Tx
// type whatever the driver.
export type Db = PgAsyncDatabase<PgQueryResultHKT>;
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
