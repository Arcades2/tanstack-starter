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
    page.getByRole("heading", { name: siteConfig.name }),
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

Its `page.goto` and `page.reload` return once the page is hydrated: the root
sets `data-hydrated` on `<html>` after hydration, and the fixture waits for
it. Navigate in a test with them or by clicking, never interact with a page
another way before it hydrates. After a click that changes page, expect
something only the new page has before filling a field both pages have
(`Email`): the old page stays until the new one is loaded. A test that blocks the app's bundles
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

## Vitest tests live in `src/test/`, which mirrors `src/`

The test of `src/<path>/<file>.ts` is `src/test/<path>/<file>.test.ts`, and it
imports the code through `@/`. The files at the root of `src/test/` are the
tools the tests share: factories, database, fake mailer.

Why: a folder of `src/` shows only the app's code, and a test is found from the
path of what it tests.

```
src/domain/posts/operations/publish-post.server.ts
src/test/domain/posts/operations/publish-post.server.test.ts
src/test/post-factory.ts
```

Check: outside `src/test/`, `noRestrictedImports` (`biome.jsonc`) refuses the
imports of `@/test/`.

## Never mock a module

Inject the dependency instead: a fake `Mailer`, MSW `mockServer.use(...)`
for an HTTP API (`docs/conventions/mocks.md`). The database is never mocked;
integration tests run on Postgres. The one exception is
`src/test/platform/db/database.server.test.ts`: the compose Postgres does not speak
Neon's HTTP protocol, so MSW answers for it.

Why: a module mock tests the wiring the test wrote, not the code that ships.

```ts
mockServer.use(
  http.post(spamCheckUrl, () => HttpResponse.json({ spam: true })),
);
```

Check: `tooling/biome/no-vi-mock.grit` (`vi.mock`, `vi.doMock`).

## Integration tests run in a transaction that rolls back

Tests of `src/domain/` and `src/platform/db/`, the SMTP mailer's test (on
Mailpit) and the spam check's (on `mockServer`) form the `integration` Vitest project (`vitest.config.ts`);
every other test is `unit` (no compose service, `make test-unit`). An
integration test takes `tx` from the `test` of `@/test/database`, passes it to
the readers and operations it tests, and creates its rows with the factories of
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

A transaction the tested code opens becomes a savepoint of the test's. To test
a rollback, call the operation in `tx.transaction(...)`, expect the rejection,
then read with `tx`.

An operation that takes `afterCommit` gets the one of `collectAfterCommit()`
(`@/test/after-commit`); `commit()` runs the effects it registered, and an
email they send is read back with `findEmail`.

```ts
const { afterCommit, commit } = collectAfterCommit();
await addComment(tx, afterCommit, commenter.id, input);
await commit();
expect((await findEmail(author.email)).Subject).toBe("New comment on “Notes”");
```
