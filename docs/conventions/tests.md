# Tests

## E2E tests drive a local production build

`make test-e2e` builds the app for production, serves it with
`vite preview` and runs `e2e/*.spec.ts` against it. Never point them at the
dev server or at a deploy preview. One spec per critical journey.

Why: the production build is what Netlify ships, and the dev server
differs from it (on-demand compilation, dev-only code paths). The compose sets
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
`playwright` service, which reaches the app through `exposeNetwork`. The build
runs on its own database, `app_e2e`, which `e2e/global-setup.ts` recreates
and migrates once per run, and sends its emails to Mailpit. Tests never reset
it: each one creates its data with unique values (`uniqueAddress()`) and looks
only at it. A test that signs in calls `useOwnClientAddress(context)` of
`e2e/accounts.ts` in its `beforeEach`, so the rate limit counts each test
apart.

A test that needs a signed-in user creates one with `createAccount()` (a
verified user with a password, written to `app_e2e` by the factories of
`src/test/`; `createAccount(name, { role: "admin" })` for another role) and
signs in with `signInAs(page, user.email)`. Only
`auth.spec.ts` goes through sign-up and the verification email.

```ts
test.beforeEach(({ context }) => useOwnClientAddress(context));

test("a user changes their name", async ({ page }) => {
  const user = await createAccount("Ada Lovelace");
  await signInAs(page, user.email);
  …
});
```

## A spec takes `test` from `e2e/fixtures.ts`

Its `page.goto` returns once the page is hydrated: the root sets
`data-hydrated` on `<html>` after hydration, and the fixture waits for it.
Navigate in a test with `page.goto` or by clicking, never interact with a
page another way before it hydrates. A test that blocks the app's bundles
sets `test.use({ waitForHydration: false })`.

Why: a field filled before hydration is reset by it, and a click on a
server-rendered button does nothing yet. The test then fails one run in a
few, under load.

```ts
import { expect } from "@playwright/test";
import { test } from "./fixtures";
```

Check: `noRestrictedImports` on `e2e/**/*.spec.ts` in `biome.jsonc`.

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

Inject the dependency instead: a fake `Mailer`, MSW `mockServer.use(...)`
for an HTTP API (`docs/conventions/mocks.md`). The database is never mocked;
integration tests run on Postgres.

Why: a module mock tests the wiring the test wrote, not the code that ships.

```ts
mockServer.use(
  http.post(spamCheckUrl, () => HttpResponse.json({ spam: true })),
);
```

Check: `tooling/biome/no-vi-mock.grit` (`vi.mock`, `vi.doMock`).

## Integration tests run in a transaction that rolls back

Tests of `src/domain/` and `src/platform/db/`, and the SMTP mailer's test
(on Mailpit), form the `integration` Vitest project (`vitest.config.ts`);
every other test is `unit` (no compose service, `make test-unit`). An
integration test takes `tx` from the `test` of `@/test/database`, passes it to
the operations it tests, and creates its rows with the factories of
`src/test/` (`createUser(tx)`). Everything is rolled back after the test.

Why: tests stay independent without cleanup, on the real Postgres and the
real migrations: `src/test/global-setup.ts` migrates a template database with
`netlify/database/migrations` and clones it once per worker.

```ts
import { test } from "@/test/database";
import { createUser } from "@/test/user-factory";

test("publishes the post", async ({ tx }) => {
  const author = await createUser(tx);
  …
});
```

A transaction the tested code opens becomes a savepoint of the test's.

## Decisions held by the code

What the code does that its names cannot say, by file.

- `e2e/accounts.ts`: a test that needs someone signed in writes a user,
  unique to the test, with a verified address and a password, straight to
  the e2e database, and skips the sign-up journey, which `auth.spec.ts`
  covers. Each test sends a random Netlify client IP header, so it gets its
  own rate limit buckets.
- `e2e/database.ts`, `e2e/global-setup.ts`: the e2e database lives on the
  compose Postgres, next to the dev one, which the e2e build never touches.
  It is recreated with the migrations production runs, once per run. Tests
  never reset it: each one creates its own data with unique values and looks
  only at it.
- `e2e/theme.spec.ts`: without the app's bundles, only the inline script in
  `<head>` can set the theme: what those pages show is the first paint.
- `src/test/global-setup.ts`, `src/test/test-databases.ts`: the integration
  databases live on the compose Postgres: a template migrated with the SQL
  migrations production runs (never `push`), cloned once per worker.
  Cloning is a file copy, far faster than migrating each worker's database.
- `src/lib/format.test.ts`: dates are at noon UTC, the same calendar day in
  every time zone the tests may run in.
