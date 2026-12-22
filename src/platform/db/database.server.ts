import { neon, Pool } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/netlify-db";
import type { PgAsyncDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import pg from "pg";

export type DatabaseDriver = "server" | "serverless";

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
      httpClient: callableNeon(connectionString),
      pool: new Pool({ connectionString }),
      connectionString,
    },
  });
}

export type Db = PgAsyncDatabase<PgQueryResultHKT>;
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

function callableNeon(connectionString: string) {
  return new Proxy(neon(connectionString), {
    apply: (client, _thisArg, [query, params, options]) =>
      client.query(query, params, options),
  });
}
