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
`env.NETLIFY_CONTEXT`, or `isProduction` (`src/client.tsx`, which has no `env`,
reads `import.meta.env.NETLIFY_CONTEXT`). Treat any other value, absent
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

export function listComments(executor: Db | Tx, postId: string) { … }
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

Regenerating a migration replaces a file a deploy preview may already have
applied: each branch's previews keep their own database, and Netlify refuses
to deploy once an applied migration is gone (`migration "…_core" has been
removed after being applied`). Delete that branch's database (next section),
or deploy from a new branch. Once `main` has deployed a migration to production,
never regenerate it: write a new one.

Why: production, pre-production and every deploy preview run exactly the SQL that was
reviewed, and integration tests migrate with the same files.

```sh
make db-generate
make db-migrate
```

## Pre-production never touches production's database

A `release/*` branch is deployed as pre-production, a Netlify branch deploy.
Netlify gives every Git branch it deploys its own database branch, copied from
production's on its first deploy, and applies the migrations there. All the
deploys of a Git branch share it: pre-production and the deploy preview of the
pull request from `release/*` into `main` run on the same one. Only a
production deploy reaches production's database. Never put a connection string
in the site's environment variables: it would bypass this.

Why: a release's migrations are tried on a copy before the merge, so one that
fails or destroys rows does it there.

Check: none in this repo; Netlify holds it.

Set it up once per site:

- add `release/*` to the branch deploys (Project configuration > Developer
  settings > Continuous deployment > Branches and deploy contexts);
- set `BETTER_AUTH_SECRET` in the branch deploys context, with its own value.
  Leave `RESEND_API_KEY` out: the copy holds real users' addresses, and
  without the key no email leaves.

In the URL, `/` and `.` become `-`: `release/1.2.0` is
`https://release-1-2-0--<site>.netlify.app`.

Delete the branch's database once the release is on `main`, since the copy
outlives it. Delete it earlier to start again from production's data: the next
deploy of the branch makes a new copy and replays the migrations production
lacks. What was entered there is lost.

```sh
netlify api deleteSiteDatabaseBranch \
  --data '{"site_id":"<site id>","branch_id":"release/1.2.0"}'
```

## The dev seed fills an empty local database

`make db-seed` creates an admin to sign in with (`admin@example.com`,
`admin password`) through better-auth's API, which hashes the password,
made-up users from `drizzle-seed`, and the Example's content: the admin's
posts (two published, one of them closed, and one draft) and three comments,
the same on every run. It needs an empty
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
MAIL_FROM="My app <noreply@example.com>"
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

## Sentry turns on with `SENTRY_DSN`

With `SENTRY_DSN` set, errors are sent to Sentry from the server and the
browser; without it the SDK is not even loaded, and the client bundle has
none of it. Set it for the builds and the functions scopes: the server reads
it at runtime, the client gets it frozen at build time. `NETLIFY_CONTEXT` is
the Sentry environment.

Never call the SDK outside `src/platform/sentry.server.ts` and
`src/platform/sentry.client.ts`. Server code reports by logging:
`log.error` sends its error (`docs/conventions/logging.md`). In the browser,
React's root error handlers and the global handlers do it. An uncaught
exception or an unhandled rejection of the server process is sent too, with no
log line. An error the app expects (`AppError`, `redirect`, `notFound`) is not sent from the browser.

An event carries the error, its stack and, from the browser, the page's URL;
one sent by `log.error` also has the event name, the request id and the user
ids. `scrubEvent` (`src/lib/error-reporting.ts`) removes query strings, email
addresses, a failed query's parameters, the value a Postgres error quotes and
the copy of a thrown object. It cannot know every message: never put what a
user typed in an error's. No tracing, no replay, no breadcrumbs, no session.

Source maps are uploaded, then deleted from the build, only when
`SENTRY_AUTH_TOKEN` is set, with `SENTRY_ORG` and `SENTRY_PROJECT`; events then
carry their release, the commit. A refused upload fails the build.

Why: one place decides what leaves for a third party. The event is sent
through `runInBackground`, so an error never delays the response; the SDK's
own `wrapFetchWithSentry` would hold it for up to 2 s on Netlify.

```sh
# Netlify site settings
SENTRY_DSN=https://…@….ingest.sentry.io/…   # builds and functions
SENTRY_AUTH_TOKEN=…                         # builds only, secret
SENTRY_ORG=…
SENTRY_PROJECT=…
```

## An external API is one file that only speaks HTTP

A third-party API is `src/platform/<api>.server.ts`: its URL, exported for the
mocks, and one function per call, which sets a timeout, parses the answer with
Valibot and throws on anything unexpected. What a failure means for the user is
decided in the domain, not here.

Why: the mock and the caller share one URL, so MSW cannot miss a request; a
slow API fails within seconds instead of holding the function; and one Feature
may let the action through where another refuses it.

```ts
// src/platform/spam-check.server.ts
export async function isSpam(text: string): Promise<boolean> {
  const response = await fetch(spamCheckUrl, {
    …,
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!response.ok) {
    throw new Error(`The spam check answered ${response.status}.`);
  }
  return v.parse(verdictSchema, await response.json()).spam;
}
```

## A link that leaves the app is built with `siteUrl`

The link of an email is `siteUrl(path)` (`@/platform/site-url.server`), never
read from the request. Locally it points at `make dev`'s port.

Why: an `afterCommit` effect has no request left, and a forged `Host` header
must not end up in someone's inbox.

```ts
siteUrl(`/posts/${post.id}`);
```
