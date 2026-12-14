# Logging

## Log through `log`, with an event name

Server code logs with `log` from `@/platform/logger.server`: one event,
`<feature>.<what happened, past tense>`, and its fields. Never `console.*`.

Why: every line comes out as one JSON object with its level, request id and
user, which is what makes it findable in the Netlify function log.

```ts
log.info("comments.comment_added", { postId, commentId });
log.warn("comments.spam_check_failed", { postId });
log.error("emails.send_failed", error, { template: "auth-verify-email" });
log.debug("http.app_error", { code });
```

Check: the `LogEvent` type (`${string}.${string}`) in
`src/platform/logger.server.ts`, and `noConsole` in `biome.jsonc`, off only for
that file.

## Log ids, never what a user typed

Fields carry ids and codes: never an email, a name, free text or a request
body.

Why: logs leave the database's access control and outlive its deletions.

```ts
// ❌
log.info("auth.user_signed_up", { email: user.email });
// ✅
log.info("auth.user_signed_up", { userId: user.id });
```

One exception: better-auth's own log sentences go out as a `message` field
(`auth.library_reported`), with every email address replaced by
`redactEmails`. Its messages are written by the library, not typed by a user,
and some carry the user's address.

Check: none, it is an Invariant held by review. `redact` in the logger blanks
`password`, `token`, `secret`, `authorization`, `cookie`, `email` and
`headers.*` as a safety net only.

## The request carries the request id and the user

`requestLoggingMiddleware` opens the request context: every line logged during
the request gets `requestId` (Netlify's `x-nf-request-id`), and `userId` and
`impersonatorId` once `setRequestUser` has run. It also logs one
`http.request` line (method, path without query string, status, `durationMs`).

Why: one id ties every line of a request together, and to the request in the
Netlify UI.

```ts
setRequestUser({ userId: session.user.id, impersonatorId });
```

## Pick the level by who must act

`error` for a failure someone must fix, `warn` for a degraded but handled
case, `info` for a business fact, `debug` for detail useful only while
investigating. `LOG_LEVEL` filters them: `info` by default in production,
`debug` in development, `silent` under Vitest unless set.

Why: production keeps `info` and above, so a line logged too high wakes
someone up, and one logged too low is gone.

```ts
log.warn("comments.spam_check_failed", { postId }); // the comment still posts
```

## Decisions held by the code

What the code does that its names cannot say, by file.

- `src/platform/logger.server.ts`: no `pid` nor `hostname`, which mean
  nothing in a Netlify Function.
- `src/domain/auth/instance.server.ts`: better-auth writes sentences, the
  one exception to "ids only"; some carry the user's address, which
  `redactEmails` removes.
- `src/middleware/request-logging.ts`: every log line of a request carries
  its request id (Netlify's `x-nf-request-id`), and each request logs one
  `http.request` line.
