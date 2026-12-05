# Tests

## E2E tests drive a local production build

`make test-e2e` builds the app for production, serves it with
`vite preview` and runs `e2e/*.spec.ts` against it. Never point them at the
dev server or at a deploy preview. One spec per critical journey.

Why: the production build is what Netlify ships, and the dev server
differs from it (on-demand compilation, dev-only code paths). The build sets
`CONTEXT=dev`, the Netlify deploy context a local build stands for, since
Netlify sets `CONTEXT` only on its own builds.

```ts
// e2e/smoke.spec.ts
test("the home page renders", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "tanstack-starter" }),
  ).toBeVisible();
});
```

The test runner runs in the `app` container; the browsers run in the
`playwright` service, which reaches the app through `exposeNetwork`.

## The Playwright image matches `@playwright/test`

The `playwright` image tag in `docker-compose.yml` equals the
`@playwright/test` version in `package.json`. Bump both together.

Why: the server and the client must speak the same protocol version, and
the image carries the browsers that version expects.

```yaml
# docker-compose.yml
image: mcr.microsoft.com/playwright:v1.65.1-noble@sha256:…
# package.json
"@playwright/test": "1.65.1"
```

Check: `scripts/checks/versions.ts`, run by `make lint`.

## Never mock a module

Inject the dependency instead: a fake `Mailer`, MSW `server.use(...)` for an
HTTP API. The database is never mocked; integration tests run on Postgres.

Why: a module mock tests the wiring the test wrote, not the code that ships.

```ts
server.use(http.post(spamCheckUrl, () => HttpResponse.json({ spam: true })));
```

Check: `tooling/biome/no-vi-mock.grit` (`vi.mock`, `vi.doMock`).
