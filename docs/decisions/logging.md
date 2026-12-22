# Logging decisions

Why the code does what its names cannot say, by file.

- `src/platform/logger.server.ts`: no `pid` nor `hostname`, which mean
  nothing in a Netlify Function.
- `src/domain/auth/instance.server.ts`: better-auth writes sentences, the
  one exception to "ids only"; some carry the user's address, which
  `redactEmails` removes.
- `src/platform/logger.server.ts`: `log.error` reports to Sentry, so
  server code has one call to make. It reports whatever `LOG_LEVEL` is.
- `src/middleware/log-request.server.ts`: every log line of a request carries
  its request id (Netlify's `x-nf-request-id`), and each request logs one
  `http.request` line.
