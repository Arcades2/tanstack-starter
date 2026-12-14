import { env } from "./env.server";

export function siteUrl(path: string): string {
  return new URL(path, env.SITE_URL ?? "http://localhost:3000").toString();
}
