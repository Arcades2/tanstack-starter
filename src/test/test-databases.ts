import { env } from "@/platform/env.server";

// The integration databases live on the compose Postgres, next to the dev
// one: a template with every migration applied, and one clone per worker.
export const templateDatabase = "app_test";

export function workerDatabase(poolId: string | number) {
  return `${templateDatabase}_${poolId}`;
}

export function databaseUrl(database: string) {
  const url = new URL(env.NETLIFY_DB_URL);
  url.pathname = `/${database}`;
  return url.toString();
}
