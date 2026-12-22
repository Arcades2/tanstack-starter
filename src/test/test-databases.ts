import { env } from "@/platform/env.server";

export const templateDatabase = "app_test";

export function workerDatabase(poolId: string | number) {
  return `${templateDatabase}_${poolId}`;
}

export function databaseUrl(database: string) {
  const url = new URL(env.NETLIFY_DB_URL);
  url.pathname = `/${database}`;
  return url.toString();
}
