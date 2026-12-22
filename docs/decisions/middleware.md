# Middleware decisions

Why the code does what its names cannot say, by file.

- `src/middleware/csrf.ts`: a request that writes (a mutating server
  function, a server route's POST) from another site is refused, judged by
  `Sec-Fetch-Site`, then `Origin`, then `Referer`. Reads stay open: a link
  from another site must load the page.
- `src/middleware/cached-read.ts`: a page rendered on the server calls its
  server functions in the same request, so the read opts in only when the
  request is for that function. Otherwise a page that did not opt in would be
  cached because of a read it uses. It opts in only once the read has
  succeeded: Start answers a server function that throws with a 200, which the
  guard cannot tell from data.
- `src/middleware/cdn-cache.server.ts`: runs around the whole handler, outside
  `paraglideMiddleware`, to see the final status, the cookies set and the
  `Vary` that Paraglide adds. It reads the clock before the handler runs: data
  read just before midnight must not last until the next one. A server function called without
  `x-tsr-serverFn` is not cached: Start may answer the same URL in another
  format.
- `src/middleware/transaction.ts`: the transaction commits when the handler
  succeeds or throws a redirect, and rolls back on any other error and on a
  server route response that is neither ok nor a redirect.
