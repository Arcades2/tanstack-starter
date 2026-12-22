import { parseCookies } from "better-auth/cookies";
import { auth } from "@/domain/auth/instance.server";
import {
  type CacheLifetime,
  type CacheOptIn,
  optInHeaderName,
  parseOptIn,
} from "@/lib/cdn-cache";
import { secondsUntilMidnight } from "@/lib/seconds-until-midnight";
import { siteConfig } from "@/lib/site-config";
import { cookieName as localeCookieName, locales } from "@/paraglide/runtime";
import { appCacheTag } from "@/platform/cdn-cache.server";

export function createCdnCacheGuard(dependencies: {
  sessionCookieName: () => Promise<string>;
  timeZone: string;
  now: () => Date;
}) {
  const maxAge = (lifetime: CacheLifetime, startedAt: Date) =>
    lifetime === "until-midnight"
      ? secondsUntilMidnight(startedAt, dependencies.timeZone)
      : thirtyDays;

  return async (
    request: Request,
    respond: () => Promise<Response>,
  ): Promise<Response> => {
    const startedAt = dependencies.now();
    const response = await respond();
    const optIn = parseOptIn(response.headers);
    if (optIn === null) {
      return response;
    }
    const sessionCookie = await dependencies.sessionCookieName();
    const guarded = new Response(response.body, response);
    const { headers } = guarded;
    headers.delete(optInHeaderName);

    if (!isCacheable(request, response, optIn, sessionCookie)) {
      headers.set("Cache-Control", "no-store");
      return guarded;
    }
    headers.set("Cache-Control", "public, max-age=0, must-revalidate");
    headers.set(
      "Netlify-CDN-Cache-Control",
      `public, durable, s-maxage=${maxAge(optIn.lifetime, startedAt)}, stale-while-revalidate=${thirtyDays}`,
    );
    headers.set("Netlify-Vary", netlifyVary(optIn, sessionCookie));
    headers.set("Netlify-Cache-Tag", appCacheTag);
    dropLocaleVary(headers);
    return guarded;
  };
}

export const guardCdnCache = createCdnCacheGuard({
  sessionCookieName: async () =>
    (await auth.$context).authCookies.sessionToken.name,
  timeZone: siteConfig.timeZone,
  now: () => new Date(),
});

function isCacheable(
  request: Request,
  response: Response,
  optIn: CacheOptIn,
  sessionCookie: string,
): boolean {
  const cookies = parseCookies(request.headers.get("Cookie") ?? "");
  return (
    request.method === "GET" &&
    !cookies.has(sessionCookie) &&
    response.status === 200 &&
    !response.headers.has("Set-Cookie") &&
    (optIn.kind === "page" || request.headers.get("x-tsr-serverFn") === "true")
  );
}

function netlifyVary(optIn: CacheOptIn, sessionCookie: string): string {
  return [
    `cookie=${localeCookieName}|${sessionCookie}`,
    `language=${locales.join("|")}`,
    ...queryVary(optIn),
  ].join(",");
}

function queryVary(optIn: CacheOptIn): Array<string> {
  if (optIn.kind === "read") {
    return ["query"];
  }
  return optIn.search.length > 0 ? [`query=${optIn.search.join("|")}`] : [];
}

function dropLocaleVary(headers: Headers) {
  const kept = (headers.get("Vary") ?? "")
    .split(",")
    .map((field) => field.trim())
    .filter((field) => field && !localeFields.has(field.toLowerCase()));
  if (kept.length > 0) {
    headers.set("Vary", kept.join(", "));
  } else {
    headers.delete("Vary");
  }
}

const localeFields = new Set(["cookie", "accept-language"]);

const thirtyDays = 30 * 24 * 60 * 60;
