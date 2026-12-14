# Middleware decisions

Why the code does what its names cannot say, by file.

- `src/middleware/csrf.ts`: a request that writes (a mutating server
  function, a server route's POST) from another site is refused, judged by
  `Sec-Fetch-Site`, then `Origin`, then `Referer`. Reads stay open: a link
  from another site must load the page.
- `src/middleware/transaction.ts`: the transaction commits when the handler
  succeeds or throws a redirect, and rolls back on any other error and on a
  server route response that is neither ok nor a redirect.
