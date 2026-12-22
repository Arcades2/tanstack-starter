# Middleware

## Global request middlewares are declared in `src/start.ts`

A middleware that runs on every request (logging, CSRF, headers) lives in
`src/middleware/`, one per file, and is listed in `requestMiddleware` of
`src/start.ts`; one that runs around every server function goes in
`functionMiddleware`. Order matters: `requestLoggingMiddleware` comes first,
so everything after it, a CSRF rejection included, logs with the request id.

One runs outside this list: `guardCdnCache`, around the whole handler in
`src/server.ts`, because it must see the final response
(`docs/conventions/cache.md`).

Why: one list shows everything a request goes through.

```ts
export const startInstance = createStart(() => ({
  requestMiddleware: [
    requestLoggingMiddleware,
    csrfMiddleware,
    noindexMiddleware,
  ],
  functionMiddleware: [errorMiddleware],
  serializationAdapters: [appErrorAdapter],
}));
```

## A middleware's server code lives in a `.server.ts` file

`src/start.ts` is bundled for the browser too, so a middleware file keeps
only its `createMiddleware(...).server(...)`: Start strips the callback from
the client bundle, not the rest of the file. Logic worth a test goes in a
sibling `*.server.ts` (`hide-unexpected-errors.server.ts`), which the
callback calls.

Why: a server-only import used outside the callback fails the build (Start's
import protection).

```ts
// src/middleware/request-logging.ts
export const requestLoggingMiddleware = createMiddleware().server(
  ({ request, next }) => logRequest(log, request, next),
);
```

## Writes are protected against CSRF

`csrfMiddleware` (`src/middleware/csrf.ts`) rejects with 403 a request that
is not `GET`, `HEAD` or `OPTIONS` unless it comes from the app's own origin
(`Sec-Fetch-Site: same-origin`, else `Origin`, else `Referer`). A request
with none of these headers is rejected too: a server route called by
another server (a webhook) needs its own `filter` exception. Reads stay
open, so a link from another site still loads the page; a server function
that writes is therefore `method: "POST"`.

Why: a mutating server function is a plain HTTP endpoint that the browser
calls with the user's cookies.

```ts
// src/middleware/csrf.ts
export const csrfMiddleware = createCsrfMiddleware({
  filter: ({ request }) => !safeMethods.has(request.method),
});
```

## A server function that needs a user lists `authMiddleware`

`authMiddleware` (`src/middleware/auth.ts`) refuses an anonymous call with
`AppError("UNAUTHENTICATED")`, puts `session` in the context and the user's
id in every log line of the request. List it first, before
`transactionMiddleware`. A public function omits it on purpose; one whose
answer depends on who asks, while a visitor may ask too (an author reads
their own draft on a public page), lists `optionalAuthMiddleware` instead,
which puts `session` or `null` in the context.

Why: the `_protected` route guard only redirects in the browser; the server
function is the real gate.

A function reserved to some users lists `requirePermission({...})` right
after it (`docs/conventions/permissions.md`). The order is fixed:
`authMiddleware`, `forbidImpersonation`, `requirePermission`,
`transactionMiddleware`. `forbidImpersonation` is for a function an
impersonating admin must not call (`docs/conventions/permissions.md`).

```ts
// src/domain/comments/server-fns.ts
export const deleteOwnCommentFn = createServerFn({ method: "POST" })
  .middleware([authMiddleware, transactionMiddleware])
  .validator(validate(commentTargetSchema))
  .handler(({ context: { tx, session }, data }) =>
    deleteOwnComment(tx, session.user.id, data),
  );
```

## A mutation lists `transactionMiddleware`

Every server function or server route method that writes lists
`transactionMiddleware` (`src/middleware/transaction.ts`) last in its
middlewares; it is never global. It puts `tx` and `afterCommit` in the
context, commits when the handler succeeds or throws a `redirect`, and rolls
back on any other error and on a server route response that is neither ok
nor a redirect. Reads stay outside a transaction and pass `db`.

Why: a mutation writes everything or nothing. Forgetting the middleware
leaves no `tx` to pass to an operation, so it does not compile.

```ts
// src/domain/posts/server-fns.ts
export const closePostFn = createServerFn({ method: "POST" })
  .middleware([
    authMiddleware,
    requirePermission({ post: ["close"] }),
    transactionMiddleware,
  ])
  .validator(validate(closePostSchema))
  .handler(({ context: { tx, afterCommit, session }, data }) =>
    closePost(tx, afterCommit, session.user.id, data),
  );
```

A mutation that must call an external API before writing skips the
middleware and calls `runInTransaction` from `@/platform/db/transaction.server`
after that call:

```ts
// src/domain/comments/server-fns.ts
export const addCommentFn = createServerFn({ method: "POST" })
  .middleware([authMiddleware, requirePermission({ comment: ["create"] })])
  .validator(validate(addCommentSchema))
  .handler(async ({ context: { session }, data }) => {
    await refuseSpam(data);
    return runInTransaction((tx, afterCommit) =>
      addComment(tx, afterCommit, session.user.id, data),
    );
  });
```

A mutation that writes only through `auth.api` (`setRoleFn`)
skips it too: better-auth writes on its own connection, outside any `tx`,
and `auth.api` must not run while one is open.

Checked while building (TanStack Start 1.169): a server function runs its
middlewares in the order listed, function and request middlewares alike.
