# Platform

## `platform/env.server.ts` is the only reader of `process.env`

Read configuration from `env`; add a variable to its schema and to
`runtimeEnvStrict`.

Why: a missing or malformed variable fails at startup, with a typed value
everywhere else.

```ts
import { env } from "@/platform/env.server";

const level = env.LOG_LEVEL;
```

Check: `noProcessEnv` in `biome.jsonc`, off only for
`src/platform/env.server.ts`, the root `*.config.ts` files and `scripts/`,
which run outside the app. Test infrastructure reads what the compose or
Vitest sets (`VITEST_POOL_ID`, `MAILPIT_URL`, `SMTP_URL`) under a
`biome-ignore`. The `.server`
suffix makes Start refuse the module in a client bundle.

## The deploy context is frozen at build time

Netlify sets `CONTEXT`, `URL` and `DEPLOY_PRIME_URL` during the build only,
and `NODE_ENV` is always `"production"` in a build. `vite.config.ts` freezes
`CONTEXT` into the bundle as `process.env.NETLIFY_CONTEXT`; read it as
`env.NETLIFY_CONTEXT`, or `isProduction`. Treat any other value, absent
included, as not production. It freezes the app's public URL the same way, as
`env.SITE_URL`: the primary domain in production, the deploy's own URL on a
preview or a branch deploy, absent locally.

Why: the runtime cannot tell a deploy preview from production otherwise, and
failing closed keeps previews out of search engines and mocks out of
production.

```ts
if (!isProduction) {
  setResponseHeader("X-Robots-Tag", "noindex");
}
```

## One database client, one `Db` and one `Tx`

`db` (`@/platform/db/client.server`) is built on `drizzle-orm/netlify-db`
everywhere: Neon in production, node-postgres against the compose Postgres
when `NETLIFY_DB_DRIVER=server` (local, tests). `@netlify/database` stays a
dependency even though no code imports it: Netlify provisions the database
only when it finds that package, and sets `NETLIFY_DB_URL` (never
`NETLIFY_DB_DRIVER`). Type executors as `Db` or `Tx` from
`@/platform/db/database.server`, never as a driver's own type. The pool lives
at module level and is never closed.

Why: one type whatever the driver, so code checked locally compiles the same
for production; closing the pool would break every later request of a warm
function instance.

```ts
import type { Db, Tx } from "@/platform/db/database.server";

export function getPost(executor: Db | Tx, id: string) { … }
```

## Tables are snake_case, with ids from `generateId`

Declare a table with `snakeCase.table` (Drizzle 1.0 has no global `casing`),
in one file per group of tables under `src/platform/db/schema/`. Its primary
key is a `uuid` filled by `generateId` (UUID v7), never by `uuidv7()` in SQL.
better-auth's tables (`schema/auth.ts`) are the exception: its CLI generates
them, and better-auth fills their ids with UUID v4 (`generateId: "uuid"`).

Why: v7 ids sort by creation time and stay at the end of the index. A custom
id function in better-auth would make its ids `text` and drop the
deterministic ids that keep its verification rows single use.

```ts
export const post = snakeCase.table("post", {
  id: uuid().primaryKey().$defaultFn(generateId),
  authorId: uuid()
    .notNull()
    .references(() => user.id),
});
```

## A column's limit is a constant of its schema file

A limit the database enforces (a `varchar` length) is an exported constant
of the table's file, `postTitleMaxLength` next to
`varchar({ length: postTitleMaxLength })`. The Feature's `schemas.ts`
imports it for the server functions' schemas and re-exports it for the
forms, since components never import `platform/`.

Why: the database, the server functions and the form refuse the same title
from one number. In a hexagonal layout the domain would own the constant and
the infrastructure import it; here `platform/` imports only `lib/`, so the
constant lives with the column and the domain reads it from there.

```ts
// src/platform/db/schema/posts.ts
export const postTitleMaxLength = 120;
export const post = snakeCase.table("post", {
  title: varchar({ length: postTitleMaxLength }).notNull(),
});
```

## Schema changes ship as committed migrations

Change the schema, then `make db-generate`: it regenerates better-auth's
tables and writes a SQL migration under `netlify/database/migrations/`. Commit
it. `make db-migrate` applies it locally; Netlify applies it before
publishing a deploy, and a failed migration blocks the publish. `make reset`
drops the local database and replays every migration. Never
`drizzle-kit push`, and never `migrate` against the hosted database.

The Starter keeps two migrations: the Core's, then the Example's, always
last. To change the Core, delete the Example's migration, generate the
Core's, then generate the Example's again.

Regenerating a migration replaces a file a deploy preview may already have
applied: each branch's previews keep their own database, and Netlify refuses
to deploy once an applied migration is gone (`migration "…_core" has been
removed after being applied`). Reset that branch's database in Netlify, or
deploy from a new branch. Once `main` has deployed a migration to production,
never regenerate it: write a new one.

Why: production and every deploy preview run exactly the SQL that was
reviewed, and integration tests migrate with the same files.

```sh
make db-generate
make db-migrate
```

## The dev seed fills an empty local database

`make db-seed` creates an admin to sign in with (`admin@example.com`,
`admin password`) through better-auth's API, which hashes the password,
made-up users from `drizzle-seed`, and the admin's posts of the Example (two
published, one draft), the same on every run. It needs an empty
database (`make reset` first), and refuses any database outside compose.
`scripts/db/seed.ts` loads `scripts/db/dev-data.ts` with Vite's module
runner, so it runs the app's own `auth`. Tests never use it: they write their
rows with the factories of `src/test/`.

Why: a fresh clone gets an admin and a list to page through in one command,
and production never runs it.

```sh
make reset
make db-seed
```

## Work after the response goes through `runInBackground`

`runInBackground(task)` (`@/platform/background.server`) hands a promise to
Netlify's `waitUntil`, which keeps the function alive until it settles; under
`vite dev` and in tests the task just runs. The task handles its own errors.

Why: an email or an `afterCommit` effect must not delay the response, and a
bare floating promise may be cut off when the function returns.

```ts
runInBackground(
  purgeCache(path).catch((error) => log.error("cache.purge_failed", error)),
);
```

## One `Mailer`, chosen by the env

`Mailer.send({ to, subject, html, text })` sends a rendered message. Two
adapters implement it: `createResendMailer` (Resend's HTTP API) when
`RESEND_API_KEY` is set, which requires `MAIL_FROM`, and `createSmtpMailer`
(Nodemailer) when `SMTP_URL` is set, which the compose points at Mailpit. With
neither set, the app starts and every send fails with a logged error. Code
sends through `sendEmail` (`docs/conventions/emails.md`), never an adapter.

Why: Netlify Functions cannot open outbound SMTP connections, and locally
nothing should reach a real inbox. One interface keeps the rest of the app
unaware of which one runs.

```sh
# Netlify site settings, production and deploy previews
RESEND_API_KEY=re_…
MAIL_FROM="tanstack-starter <noreply@example.com>"
```

## Auth needs its secret in every context

`BETTER_AUTH_SECRET` (32 characters or more, `openssl rand -base64 32`) signs
better-auth's cookies and tokens: the app does not start without it. Set a
different one per Netlify context; the compose sets a local one.
`AUTH_SIGN_UP=false` closes sign-up.

Why: a secret shared between a preview and production would let a cookie
signed on one be trusted by the other.

```sh
# Netlify site settings, one value per context
BETTER_AUTH_SECRET=…
```

## Google sign-in turns on with its two variables

`GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`, from an OAuth client of the
Google Cloud console, turn on "Continue with Google" on the sign-in and
sign-up pages; with either one missing, the button is not shown. Register
`<SITE_URL>/api/auth/callback/google` as a redirect URI of the client, one per
URL that offers it: production, and only the previews you register.
`AUTH_SIGN_UP=false` closes Google sign-up too. The compose sets neither, and
the e2e tests never use Google.

Why: Google refuses a redirect URI it does not know, and a deploy preview's
URL changes with every deploy. Leave the variables unset in the deploy
previews context rather than show a button that fails.

```sh
# Netlify site settings, production context
GOOGLE_CLIENT_ID=….apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=…
```

## Decisions held by the code

What the code does that its names cannot say, by file.

- `src/lib/site-config.ts`: the site name is what a Derived app renames
  first: it shows in the header, the footer and the page title, and is not
  translated.
- `src/middleware/noindex.ts`: everything but production stays out of search
  engines (deploy previews, branch deploys, local builds). Fail-safe: an
  unknown context is not production.
- `src/platform/background.server.ts`: a task runs after the response;
  Netlify keeps the function alive until it settles (within the function's
  60 s). Outside a Netlify request (vite dev, tests) there is no context to
  wait on, so the task just runs. The task handles its own errors.
- `src/platform/db/client.server.ts`: the pool lives as long as the function
  instance and is never closed: a warm instance reuses its connections. A
  script that loads it (the seed) ends with `process.exit`.
- `src/platform/db/database.server.ts`: one adapter everywhere: Neon over
  HTTP for queries and over WebSocket for transactions in production
  (`serverless`), node-postgres against the compose Postgres locally and in
  tests (`server`).
- `src/platform/env.server.ts`, the variables:
  - `DATABASE_URL`: set by Netlify Database in production; the compose
    Postgres locally.
  - `DATABASE_DRIVER`: `server` switches the adapter to node-postgres,
    required against a plain Postgres. Netlify leaves it unset: Neon's
    serverless driver.
  - `RESEND_API_KEY`: picks the mailer: Resend when set (Netlify), else SMTP
    (Mailpit in the compose).
  - `EMAIL_FROM`: the sender, `Name <address>`; a domain verified on Resend
    in production. Required with `RESEND_API_KEY`.
  - `SITE_URL`: the app's public URL, frozen into the bundle by
    `vite.config.ts` from Netlify's build variables; the links of auth emails
    point there. Absent locally, where any localhost port is accepted.
  - `AUTH_SIGN_UP`: `false` closes sign-up; only existing accounts sign in.
  - `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`: both set turn on "Continue
    with Google": an OAuth client of the Google Cloud console, whose
    redirect URI is `<SITE_URL>/api/auth/callback/google`.
- `scripts/db/reset.ts` drops and recreates the local database, and
  `make reset` replays every migration; `scripts/db/seed.ts` fills it
  (`make db-seed`). Both refuse any database but the compose one, so they
  never run in production.
- The seed goes through the app's own better-auth instance, which hashes the
  password as sign-in expects, and which only Vite can load (the `@/`
  alias, `.tsx` email templates). It writes one transaction per post, in
  order: `publishPost` dates a post with the transaction's `now()`, so each
  one is published after the one before.
- `scripts/db/strip-auth-relations.ts`: better-auth's CLI writes Drizzle 0.x
  relations (`relations()` from `drizzle-orm`), which Drizzle 1.0 no longer
  exports. Its adapter does not need them, so `make db-generate` drops them
  from the generated schema.
