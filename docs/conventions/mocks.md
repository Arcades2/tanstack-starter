# Mocks

## A third-party API is mocked in `src/mocks/apis.ts`, behind a flag

Add one entry to `mockedApis`, keyed by the API's name: its MSW handlers and
one `enabled` flag for all of them. `src/server.ts` calls `startMocks()` at boot, which starts
`msw/node` with the handlers of every enabled API. A request no handler
answers reaches the network.

Why: a developer works without the real service, locally and on previews; a
flag turned off reaches the real API from a preview without deleting the
handlers.

```ts
// src/mocks/apis.ts
export const mockedApis = {
  spamCheck: {
    enabled: true,
    handlers: [
      http.post(spamCheckUrl, async () => {
        await delay(800);
        return HttpResponse.json({ spam: false });
      }),
    ],
  },
} satisfies Record<string, MockedApi>;
```

`mocks/` imports only `platform/` and `lib/`, and only `src/server.ts` and
tests import it (`docs/conventions/imports.md`).

Check: the `noRestrictedImports` overrides in `biome.jsonc`.

## Mocks never run in production

`startMocks` starts MSW only when the deploy context (`env.NETLIFY_CONTEXT`,
`docs/conventions/platform.md`) is `deploy-preview`, `branch-deploy` or
`dev`. Any other value, absent included, starts nothing. The compose sets
`CONTEXT=dev`: every local run, `make build` and the e2e build included, is
the `dev` context and mocks. Only Netlify builds production.

Why: fail-closed. A build that lost its context must reach the real APIs,
never answer production traffic with fake data.

```ts
if (context === undefined || !mockedContexts.includes(context)) {
  return;
}
```

Check: `src/mocks/start.server.test.ts`.

## Integration tests mock with `mockServer.use(...)`

Integration tests ignore `mockedApis`: `src/test/mock-server.ts`, a setup
file of the `integration` Vitest project, starts an MSW server with no
handler. A test adds the handlers it needs with `mockServer.use(...)`, reset
after each test. A request no handler answers fails the test
(`onUnhandledFrame: "error"`, MSW 3's name for `onUnhandledRequest`). Test
infrastructure that speaks HTTP, like Mailpit, wraps its requests in
`bypass(...)`.

Why: a test states the answer it depends on, and no integration test reaches
a real API by accident.

```ts
import { mockServer } from "@/test/mock-server";

test("refuses a spam comment", async ({ tx }) => {
  mockServer.use(
    http.post(spamCheckUrl, () => HttpResponse.json({ spam: true })),
  );
  …
});
```

## Decisions held by the code

What the code does that its names cannot say, by file.

- `src/mocks/start.server.ts`: only listed Netlify deploy contexts mock
  third-party APIs. Fail-closed: any other value, absent or unknown
  included, reaches the real APIs.
