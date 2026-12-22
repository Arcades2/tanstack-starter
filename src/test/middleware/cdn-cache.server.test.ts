import { describe, expect, test } from "vitest";
import { cachedPage, optInHeaders } from "@/lib/cdn-cache";
import { createCdnCacheGuard } from "@/middleware/cdn-cache.server";

const midnightInParis = new Date("2026-03-28T23:00:00Z");

function guard(request: Request, response: Response) {
  const guardCdnCache = createCdnCacheGuard({
    sessionCookieName: () => Promise.resolve("app.session_token"),
    timeZone: "Europe/Paris",
    now: () => midnightInParis,
  });
  return guardCdnCache(request, () => Promise.resolve(response));
}

const pageOptIn = cachedPage("until-edited")();
const readOptIn = optInHeaders({ kind: "read", lifetime: "until-edited" });

function pageRequest(init?: RequestInit) {
  return new Request("https://example.com/events", init);
}

function readRequest(headers: Record<string, string>) {
  return new Request("https://example.com/_serverFn/abc?payload=1", {
    headers,
  });
}

function rendered(
  headers: Record<string, string>,
  init: { status?: number; cookie?: string } = {},
) {
  const response = new Response("<html>", {
    status: init.status ?? 200,
    headers: { ...headers, Vary: "Cookie, Accept-Language" },
  });
  if (init.cookie) {
    response.headers.append("Set-Cookie", init.cookie);
  }
  return response;
}

function expectNotStored(response: Response) {
  expect(response.headers.get("Cache-Control")).toBe("no-store");
  expect(response.headers.has("Netlify-CDN-Cache-Control")).toBe(false);
  expect(response.headers.has("Netlify-Vary")).toBe(false);
  expect(response.headers.has("Netlify-Cache-Tag")).toBe(false);
}

describe("the CDN cache guard", () => {
  test("lets the CDN alone keep a page served to a visitor, one copy per language", async () => {
    const response = await guard(pageRequest(), rendered(pageOptIn));

    expect(Object.fromEntries(response.headers)).toEqual({
      "content-type": "text/plain;charset=UTF-8",
      "cache-control": "public, max-age=0, must-revalidate",
      "netlify-cdn-cache-control":
        "public, durable, s-maxage=2592000, stale-while-revalidate=2592000",
      "netlify-vary":
        "cookie=PARAGLIDE_LOCALE|app.session_token,language=en|fr",
      "netlify-cache-tag": "app",
    });
    expect(await response.text()).toBe("<html>");
  });

  test("keeps the rest of Vary", async () => {
    const page = rendered(pageOptIn);
    page.headers.set("Vary", "Accept-Encoding, cookie, Accept-Language");

    const response = await guard(pageRequest(), page);

    expect(response.headers.get("Vary")).toBe("Accept-Encoding");
  });

  test("varies a page on the search parameters it names", async () => {
    const response = await guard(
      pageRequest(),
      rendered(cachedPage("until-edited", { search: ["page", "tag"] })()),
    );

    expect(response.headers.get("Netlify-Vary")).toContain(",query=page|tag");
  });

  test("caches a server function's JSON, on its whole query string", async () => {
    const response = await guard(
      readRequest({ "x-tsr-serverFn": "true" }),
      rendered(readOptIn),
    );

    expect(response.headers.get("Netlify-CDN-Cache-Control")).toContain(
      "s-maxage=2592000",
    );
    expect(response.headers.get("Netlify-Vary")).toBe(
      "cookie=PARAGLIDE_LOCALE|app.session_token,language=en|fr,query",
    );
  });

  test("keeps until-midnight to the end of the day, 23 hours when clocks go forward", async () => {
    const response = await guard(
      pageRequest(),
      rendered(cachedPage("until-midnight")()),
    );

    expect(response.headers.get("Netlify-CDN-Cache-Control")).toBe(
      "public, durable, s-maxage=82800, stale-while-revalidate=2592000",
    );
  });

  test("counts until-midnight from the start of the request, before its data was read", async () => {
    const clock = { now: new Date("2026-03-28T22:59:58Z") };
    const guardCdnCache = createCdnCacheGuard({
      sessionCookieName: () => Promise.resolve("app.session_token"),
      timeZone: "Europe/Paris",
      now: () => clock.now,
    });

    const response = await guardCdnCache(pageRequest(), () => {
      clock.now = midnightInParis;
      return Promise.resolve(rendered(cachedPage("until-midnight")()));
    });

    expect(response.headers.get("Netlify-CDN-Cache-Control")).toContain(
      "s-maxage=2,",
    );
  });

  test("leaves alone a response that did not opt in", async () => {
    const page = rendered({});

    const response = await guard(pageRequest(), page);

    expect(response).toBe(page);
    expect(response.headers.has("Cache-Control")).toBe(false);
  });

  test("does not store a response to a signed-in user", async () => {
    const request = pageRequest({
      headers: { Cookie: "theme=dark; app.session_token=abc.def" },
    });

    expectNotStored(await guard(request, rendered(pageOptIn)));
  });

  test.each([404, 500, 307])("does not store a %i", async (status) => {
    expectNotStored(
      await guard(pageRequest(), rendered(pageOptIn, { status })),
    );
  });

  test("does not store a response that sets a cookie", async () => {
    expectNotStored(
      await guard(pageRequest(), rendered(pageOptIn, { cookie: "seen=1" })),
    );
  });

  test("does not store the answer to a POST", async () => {
    expectNotStored(
      await guard(pageRequest({ method: "POST" }), rendered(pageOptIn)),
    );
  });

  test("does not store a server function called without its header", async () => {
    expectNotStored(await guard(readRequest({}), rendered(readOptIn)));
  });
});
