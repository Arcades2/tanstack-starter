# Platform decisions

Why the code does what its names cannot say, by file.

- `src/lib/site-config.ts`: the site name is what a Derived app renames
  first: it shows in the header, the footer and the page title, and is not
  translated. `timeZone` is where the app's day ends, for what is cached
  until midnight.
- `src/middleware/noindex.ts`: everything but production stays out of search
  engines (deploy previews, branch deploys, local builds). Fail-safe: an
  unknown context is not production.
- `src/platform/background.server.ts`: a task runs after the response;
  Netlify keeps the function alive until it settles (within the function's
  60 s). Outside a Netlify request (vite dev, tests) there is no context to
  wait on, so the task just runs. The task handles its own errors.
- `src/platform/cdn-cache.server.ts`: one tag for everything cached, so a
  mutation never has to know which pages show what it changed. `purgeCache`
  comes from `@netlify/cache`: the one of `@netlify/functions` is deprecated.
  The purge does nothing outside a Netlify deploy, where it would throw for
  want of a site and a token.
- `src/platform/db/client.server.ts`: the pool lives as long as the function
  instance and is never closed: a warm instance reuses its connections. A
  script that loads it (the seed) ends with `process.exit`.
- `src/platform/db/database.server.ts`: one adapter everywhere: Neon over
  HTTP for queries and over WebSocket for transactions in production
  (`serverless`), node-postgres against the compose Postgres locally and in
  tests (`server`).
  `callableNeon`: `drizzle-orm` 1.0.0-rc.6 calls the Neon client as a plain
  function, which `@neondatabase/serverless` 1.x refuses, so every call goes
  to its `query`. Drop it once `database.server.test.ts` passes without it.
- `src/platform/env.server.ts`, the variables:
  - `NETLIFY_DB_URL`: set by Netlify Database in production; the compose
    Postgres locally.
  - `NETLIFY_DB_DRIVER`: `server` switches the adapter to node-postgres,
    required against a plain Postgres. Netlify leaves it unset: Neon's
    serverless driver.
  - `RESEND_API_KEY`: picks the mailer: Resend when set (Netlify), else SMTP
    (Mailpit in the compose).
  - `MAIL_FROM`: the sender, `Name <address>`; a domain verified on Resend
    in production. Required with `RESEND_API_KEY`.
  - `SITE_URL`: the app's public URL, frozen into the bundle by
    `vite.config.ts` from Netlify's build variables; the links of auth emails
    point there. Absent locally, where any localhost port is accepted.
  - `AUTH_SIGN_UP`: `false` closes sign-up; only existing accounts sign in.
  - `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`: both set turn on "Continue
    with Google": an OAuth client of the Google Cloud console, whose
    redirect URI is `<SITE_URL>/api/auth/callback/google`.
  - `SENTRY_DSN`: turns Sentry on. Public: the browser gets it too, frozen into
    its bundle by `vite.config.ts`.
- `scripts/db/reset.ts` drops and recreates the local database, and
  `make reset` replays every migration; `scripts/db/seed.ts` fills it
  (`make db-seed`). Both refuse any database but the compose one, so they
  never run in production.
- `scripts/db/seed.ts`: the seed goes through the app's own better-auth instance, which hashes the
  password as sign-in expects, and which only Vite can load (the `@/`
  alias, `.tsx` email templates).
- `scripts/db/example-data.ts`: one transaction per post, in order:
  `publishPost` dates a post with the transaction's `now()`, so each one is
  published after the one before.
- `scripts/db/strip-auth-relations.ts`: better-auth's CLI writes Drizzle 0.x
  relations (`relations()` from `drizzle-orm`), which Drizzle 1.0 no longer
  exports. Its adapter does not need them, so `make db-generate` drops them
  from the generated schema.
- `src/platform/sentry.server.ts`: the SDK is imported only with a DSN, which
  spares a cold start without one. `defaultIntegrations` is a closed list:
  the SDK's own adds tracing, sessions and breadcrumbs, even at
  `tracesSampleRate: 0`. It leaves out `dedupeIntegration`, which would drop
  the same error met by the next request. `enableRuntimeChannelInjection` is off: it patches
  modules as they load, for spans the app does not record.
- `src/server.ts`: imports `sentry.server` first, to start it as early as
  possible. Its init awaits the SDK, so only the modules that depend on it (the
  logger, and whatever logs) are sure to load after.
- `src/client.tsx`: Start's default client entry, plus React's root error
  handlers, which only the caller of `hydrateRoot` can set. A component that
  fails only during SSR reaches Sentry as React's error 419, without its
  message; the function log has it.
- `src/lib/error-reporting.ts`: shared by the server and the browser, so both
  send the same things.
- `vite.config.ts`: Sentry's plugin comes last and only with
  `SENTRY_AUTH_TOKEN`; its instrumentation of the app's code is off.
