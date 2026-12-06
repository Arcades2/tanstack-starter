# Middleware

## Global request middlewares are declared in `src/start.ts`

A middleware that runs on every request (logging, headers) lives in
`src/middleware/`, one per file, and is listed in `requestMiddleware` of
`src/start.ts`. Order matters: `requestLoggingMiddleware` comes first, so
everything after it logs with the request id.

Why: one list shows everything a request goes through.

```ts
export const startInstance = createStart(() => ({
  requestMiddleware: [requestLoggingMiddleware, noindexMiddleware],
}));
```

## A mutation lists `transactionMiddleware`

Every server function or server route method that writes lists
`transactionMiddleware` (`src/middleware/transaction.ts`) last in its
middlewares; it is never global. It puts `tx` and `afterCommit` in the
context, commits when the handler succeeds or throws a `redirect`, and rolls
back on any other error and on a server route response that is neither ok
nor a redirect. Reads stay outside a transaction and pass `db`.

Why: a mutation writes everything or nothing. Forgetting the middleware
leaves no `tx` to pass to a service, so it does not compile.

```ts
export const publishPostFn = createServerFn({ method: "POST" })
  .middleware([authMiddleware, transactionMiddleware])
  .handler(({ context: { tx, afterCommit, session }, data }) =>
    publishPost(tx, afterCommit, session.user, data),
  );
```

A mutation that must call an external service before writing skips the
middleware and calls `runInTransaction` from `@/platform/db/transaction.server`
after that call.

Checked while building (TanStack Start 1.169): a server function runs its
middlewares in the order listed, function and request middlewares alike.
