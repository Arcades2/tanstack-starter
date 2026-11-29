# Logs and observability on Netlify

Research for [issue #29](https://github.com/Arcades2/tanstack-starter/issues/29). Question: which platform facts must the Starter's server logging and minimal observability respect on Netlify, when TanStack Start SSR runs in the Netlify Function built by `@netlify/vite-plugin-tanstack-start`? Feeds the grilling ticket [#30](https://github.com/Arcades2/tanstack-starter/issues/30).

Researched 2026-11-29. Sources pinned where possible:

- Netlify docs (docs.netlify.com) and pricing page, read on 2026-11-29.
- `netlify/framework-adapters` @ `5c0ac3e` (`@netlify/vite-plugin-tanstack-start` 1.3.20).
- `netlify/primitives` @ `9aaef51`.
- `@netlify/serverless-functions-api` 2.31.0 (published npm bundle; its source is not public).
- `TanStack/router` @ `75f1d84` (`@tanstack/react-start` 1.170.0).
- `getsentry/sentry-javascript` @ `6dab20b` (`@sentry/tanstackstart-react` 11.20.0).
- pino 10.4.0, pino-pretty 13.2.0 (docs on `pinojs/pino` and `pinojs/pino-pretty` main).

"To validate" marks what no source settles and needs a check on a real deploy.

## Answer

1. **SSR runs in an ordinary Netlify Function**, not in Netlify Server (Early Access). The plugin writes `.netlify/v1/functions/server.mjs`, which re-exports the server entry's `fetch` ([build.ts](https://github.com/netlify/framework-adapters/blob/5c0ac3e6088ba3d0371d375e49167acde916cadb/packages/vite-plugin/src/lib/build.ts)). Function log rules apply.
2. **`console.*` goes to the function log**: at least 24 h retention (7 days on "certain plans"), live tail, text filter on request ID, message or level, CLI `netlify logs`. **Log drains are Enterprise only.** Observability (search across function logs) is 24 h on Free/Personal, 7 days on Pro.
3. **Nothing documents that a JSON line is parsed** into fields, nor how the level column is derived for a function. To validate.
4. **pino works in the function if used without a transport**, with a synchronous destination (pino's own advice for Lambda). Bundled without transport it needs no extra worker files (tested). About 21 KB gzipped bundled.
5. **Request ID**: the platform sends `x-nf-request-id` on the incoming request; the runtime builds `context.requestId` from it. A TanStack Start request middleware can read `request.headers.get('x-nf-request-id')`. `AsyncLocalStorage` is available: both Netlify (`getContext()`) and TanStack Start rely on it.
6. **Errors**: `@sentry/tanstackstart-react` is the official SDK. Free plan: 1 user, 5k errors, 30-day lookback. Its server wrapper flushes in-band when it detects serverless (`NETLIFY` or `LAMBDA_TASK_ROOT`), delaying the response by up to 2 s. Netlify's own Sentry integration wraps classic function handlers and brings nothing usable for the plugin-generated SSR function.
7. **Local pretty output** without changing logger: `pino-pretty` as an in-process stream in dev only, or piping `| pino-pretty`.

## Evidence

### Where `console.*` goes, retention, search, levels

- The function log shows "Start of each invocation" and "Any `console.log()` statements you include in your function code". Source: https://docs.netlify.com/build/functions/logs/
- Retention: "Logs are retained for at least 24 hours of function activity, even after a new function deployment. This log retention period increases to 7 days for certain pricing plans." The page does not say which plans. Same source. To validate (probably Pro and above).
- Search: live tail ("Real-time"), time filters (last hour, day, 7 days, custom), and "simple text matches on request ID, message, or log level". Same source.
- Levels listed: `INFO`, `ERROR`, `WARN`, `FATAL`, `DEBUG`, `TRACE`. The CLI filters with `netlify logs --level trace|debug|info|warn|error|fatal`, `--json` outputs JSON Lines, `--follow` streams. Same source, and the CLI changelog: https://www.netlify.com/changelog/2026-05-01-netlify-logs-cli-command/
- **How a level is assigned to a function line is not documented.** For Netlify Server (a different product), "The severity of each line comes from the `console` method that logged it", and lines written "directly to `process.stdout` or `process.stderr`, which some logging libraries do" are not tied to a request (https://docs.netlify.com/build/server/logs/). The Functions page has no such statement. The runtime bundle declares `wrapConsoleMethod(original, logLevel)` / `patchConsole()` with levels `debug | info | warn | error` (`@netlify/serverless-functions-api` 2.31.0, `dist/console_metadata.d.ts`), but the implementation is not in the published `index.js`. To validate: does `console.error` show as `ERROR`, does a raw `process.stdout.write` line keep its request ID, is a JSON line with `"level":"error"` recognised.
- **Structured JSON**: no Netlify page says that a JSON log line is parsed into fields in the UI. To validate. Text search still matches inside the JSON.

### Size limits

- "For functions using the Lambda compatibility mode, historical function log output is limited to 4 KB total per invocation [...] only the last 4 KB of the log is retained". "For logs sent via Log Drains, the output for a single log entry is limited to 700 KB." Source: https://docs.netlify.com/build/functions/logs/
- The log drains page says instead: "Function log output is limited to 4 KB total per invocation. If a log's output exceeds 4 KB, only the last 4 KB of the log is sent". Source: https://docs.netlify.com/manage/monitoring/log-drains/. The two pages disagree. The SSR function is a modern (non-Lambda-compat) function: it exports a `fetch(Request)` handler. No limit is documented for its UI log. To validate.

### Log drains

- "This feature is available on Enterprise plans." Source: https://docs.netlify.com/manage/monitoring/log-drains/ (also https://docs.netlify.com/build/functions/logs/). The pricing page lists "Log drains" under Enterprise only: https://www.netlify.com/pricing/
- Destinations: Datadog, New Relic, Axiom, Azure Monitor, Sumo Logic, Splunk Cloud Platform, Logflare, Amazon S3, General HTTP endpoint (JSON or NDJSON). **Better Stack is not listed**; it would need the General HTTP endpoint (to validate). Log types: traffic, functions, edge functions, server, deploys, WAF. Same source.
- Function log entry fields: `account_id`, `branch`, `deploy_id`, `duration`, `function_name`, `function_type`, `level`, `message`, `log_type`, `method`, `path`, `request_id`, `site_id`, `status_code`, `timestamp`. Our own JSON would arrive as a string inside `message`. Same source.
- Without Enterprise, the only way to ship logs elsewhere is from the app itself (HTTP to a log service, flushed with `waitUntil`). Not researched further.

### Observability (credit-based plans)

- "available on Credit-based plans, including Free, Personal, and Pro, Business, and Enterprise plans". Time window: Free and Personal 24 h, Pro 7 days, Enterprise 30 days. Search covers "Any text in function and edge function logs" and request IDs. No alerting, "no programmatic access". Not available on legacy plans. Source: https://docs.netlify.com/manage/monitoring/observability/overview/
- Pricing page: Personal includes "1-day observability"; Free does not list it (https://www.netlify.com/pricing/). Slight mismatch with the docs. To validate.

### Function runtime facts

- Node runtime follows the build's Node version (fallback Node.js 24); `AWS_LAMBDA_JS_RUNTIME` overrides it. Synchronous execution limit 60 s. Default memory 1024 MB. Default region `cmh` (US East, Ohio). Source: https://docs.netlify.com/build/functions/configuration/
- `context.waitUntil()` extends the function "without blocking the response to the client", for tasks such as "emitting analytics events or dispatching logs". Its duration counts in logs, metrics and billing, and it is bounded by the execution limit. Available for functions deployed on or after 2025-03-20. Source: https://docs.netlify.com/build/functions/api/#waituntil
- `getContext()` from `@netlify/functions` "Returns the Context object for the current request [...] inside a web framework", and "Throws when called outside an active request". Source: https://docs.netlify.com/build/functions/api/#getcontext. So TanStack Start code reaches `waitUntil` and `requestId` with `getContext()`, since the generated function does not pass `context` through to Start.

### Logger: pino in a serverless function

- "Asynchronous logging in AWS Lambda functions will tend to cause delayed or lost log messages", so "always use a destination with `sync: true`" there. Source: https://github.com/pinojs/pino/blob/main/docs/asynchronous.md. Netlify Functions run on AWS Lambda (the `AWS_LAMBDA_JS_RUNTIME` setting above), so the advice applies.
- Transports run "in a separate worker thread", asynchronously unless `sync: true` (https://github.com/pinojs/pino/blob/main/docs/transports.md). Bundling pino with transports needs extra emitted files (`thread-stream` worker, `pino/file`, the transport) and `__bundlerPathsOverrides` (https://github.com/pinojs/pino/blob/main/docs/bundling.md). **Conclusion: no transport in production.** Write JSON to stdout synchronously, and let the platform collect it.
- Tested here (pino 10.4.0, esbuild, Node 26): `pino()` bundled into one ESM file with no `node_modules` runs and prints JSON; no worker file needed without a transport. A destination object with a `write(msg)` method (`pino({}, { write: (s) => console.log(s.trimEnd()) })`) also works. The latter routes pino through `console`, which keeps Netlify's per-request association if it depends on `console` (see "Levels" above, to validate). The API lists `DestinationStream` with `write(msg)` (https://github.com/pinojs/pino/blob/main/docs/api.md).
- Default level is numeric (`"level":30`); `formatters.level(label, number)` changes its shape, so it can emit `"level":"info"` (https://github.com/pinojs/pino/blob/main/docs/api.md). `mixin()` adds fields to every line and "must synchronously return an object"; `logger.child(bindings)` binds fields. Same source.
- Redaction is built in: `redact: ['path.to.key', 'stuff[*].secret']`, with `censor` or `remove: true` (https://github.com/pinojs/pino/blob/main/docs/redaction.md).
- **Bundle cost** (measured here, esbuild `--minify`, Node platform): pino 10.4.0 is 64 KB minified, 21 KB gzipped. consola 3.4.2 is 76 KB / 23 KB. Negligible for a server function. Plain `console` + a thin JSON wrapper costs nothing, but has no redaction, child loggers or levels.
- Sentry's `pinoIntegration` captures pino calls as Sentry logs (optionally errors), for `pino >=8.0.0 <11` (https://docs.sentry.io/platforms/javascript/guides/node/configuration/integrations/pino/). Whether it works when Sentry is imported in the bundle rather than preloaded with `--import` is not stated. To validate.

### Request correlation

- `context.requestId` is "A string containing the Netlify request ID", e.g. `01FDWR77JMF2DA1CHF5YA6H07C` (https://docs.netlify.com/build/functions/api/#requestid).
- The runtime reads it from the request header: `requestId: ds(r)` with `ds = e => e.headers.get("x-nf-request-id") || ""` (`@netlify/serverless-functions-api` 2.31.0, `dist/index.js`). Inferred from the bundle, not documented. So `request.headers.get('x-nf-request-id')` in a TanStack Start middleware gives the same ID.
- Netlify also returns `x-nf-request-id` on every response, 404s and redirects included. Netlify support asks for it to find a request in their logs (https://answers.netlify.com/t/support-guide-netlify-support-asked-for-the-x-nf-request-id-header-what-is-it-and-how-do-i-find-it/4385; a Netlify support guide, not docs). The function log can be filtered by request ID (functions logs page above).
- Locally, Netlify's dev emulation generates a ULID and sets `x-nf-request-id` on the request it builds (`generateRequestID = () => ulid()`, [request_id.ts](https://github.com/netlify/primitives/blob/9aaef511171ed36ef22e802f51baec04b5f9e143/packages/dev/src/lib/request_id.ts); [reqres.ts](https://github.com/netlify/primitives/blob/9aaef511171ed36ef22e802f51baec04b5f9e143/packages/dev/src/lib/reqres.ts)). Whether that header reaches TanStack Start's SSR handler under `vite dev` is not clear (the header is set on a normalized `Request`, and Vite serves SSR through its own middleware). To validate; plan a fallback (`crypto.randomUUID()`).
- **TanStack Start request middleware**: `createMiddleware().server(({ next, request }) => ...)`, registered globally in `src/start.ts` through `createStart(() => ({ requestMiddleware: [...] }))`. It "runs before every request, including server routes, SSR, and server functions", and `next({ context: {...} })` passes context downstream ([middleware.md](https://github.com/TanStack/router/blob/75f1d84f17c92f275cc7c16e9a4c004e1229edc6/docs/start/framework/react/guide/middleware.md)). Server code can also call `getRequest()` / `getRequestHeader(name)` ([internal-request-response.ts](https://github.com/TanStack/router/blob/75f1d84f17c92f275cc7c16e9a4c004e1229edc6/packages/start-server-core/src/internal-request-response.ts)).
- **`AsyncLocalStorage`**: TanStack Start keeps its per-request `StartEvent` in a global `AsyncLocalStorage` (same file, `import { AsyncLocalStorage } from 'node:async_hooks'`). Netlify's `getContext()` reads a global `AsyncLocalStorage` shared with the runtime ([context_store.ts](https://github.com/netlify/primitives/blob/9aaef511171ed36ef22e802f51baec04b5f9e143/packages/functions/prod/src/lib/context_store.ts)). So a logger `mixin()` can read the request ID from an `AsyncLocalStorage` set by the middleware (or from `getContext().requestId`, which throws outside a request).
- TanStack Start's own observability guide shows only `console` logging, a request-logger middleware, and a production branch that prints `JSON.stringify({ timestamp, level, message, ... })` with `console.log` ([observability.md](https://github.com/TanStack/router/blob/75f1d84f17c92f275cc7c16e9a4c004e1229edc6/docs/start/framework/react/guide/observability.md)). It names Sentry as partner.

### Errors: Sentry with TanStack Start on Netlify

- Official SDK `@sentry/tanstackstart-react`, requires `@tanstack/react-start` 1.169.0 or newer. Setup: `instrument.client.ts`; `instrument.server.mjs` loaded by the Vite plugin with Nitro, otherwise "add `--import` to your start command or import the file at the top of `src/server.ts`"; `wrapFetchWithSentry` around the server entry; `sentryGlobalRequestMiddleware` and `sentryGlobalFunctionMiddleware` first in `createStart()` (and re-add `createCsrfMiddleware`, since a custom `start.ts` disables the default CSRF protection); `sentryTanstackStart` Vite plugin last, with `org`, `project`, `authToken` (`SENTRY_AUTH_TOKEN`), which uploads source maps in production builds. Loader and `beforeLoad` errors need `onError` per route. Source: https://docs.sentry.io/platforms/javascript/guides/tanstackstart-react/manual-setup/
- On Netlify there is no start command, so the server init must be imported at the top of `src/server.ts`. Without `--import`, OpenTelemetry auto-instrumentation of Node modules is likely partial (errors still captured through the wrapper and middlewares). To validate.
- `wrapFetchWithSentry` calls `await flushIfServerless()` in a `finally`, before returning the response ([wrapFetchWithSentry.ts](https://github.com/getsentry/sentry-javascript/blob/6dab20ba06e19250fce0767508604a1cb7658409/packages/tanstackstart-react/src/server/wrapFetchWithSentry.ts)). `flushIfServerless` uses `waitUntil` only on Cloudflare and Vercel; when `NETLIFY` or `LAMBDA_TASK_ROOT` is set it does a plain `await flush(2000)` ([flushIfServerless.ts](https://github.com/getsentry/sentry-javascript/blob/6dab20ba06e19250fce0767508604a1cb7658409/packages/core/src/utils/flushIfServerless.ts)). Consequences: the response waits for the flush (up to 2 s timeout, near zero when the queue is empty). Whether `NETLIFY` or `LAMBDA_TASK_ROOT` is set at function runtime is not documented (Netlify lists only `URL`, `SITE_NAME`, `SITE_ID` as runtime read-only variables, https://docs.netlify.com/build/functions/environment-variables/). If neither is set, events may be lost when the function freezes. To validate.
- Free (Developer) plan: "1 User", "5k errors", "5M spans", "50 replays", "5GB" logs, "30-day lookback". Team: $29/mo monthly. Source: https://sentry.io/pricing/
- What Netlify's integration brings: the Sentry **build plugin** (releases, source maps, commit data on each build, per https://www.netlify.com/integrations/sentry/) is archived; Netlify's post says "The Sentry Build plugin is now archived" and its repo is read-only (https://www.netlify.com/blog/sentry-integration/, https://github.com/getsentry/sentry-netlify-build-plugin). The current integration (`@netlify/sentry`) monitors Functions by wrapping each handler (`wrap(withSentry)`) after pasting the DSN in the UI (same blog post). The SSR function is generated by the Vite plugin, so there is no handler to wrap. **For TanStack Start, it brings nothing beyond the official SDK**, whose Vite plugin already uploads source maps. The integrations page also lists a Sentry MCP connector for agents.

### Local (Docker container): pretty output with the same logger

- "We recommend against using `pino-pretty` in production". Usage: CLI pipe `node app.js | pino-pretty`, or in process as a stream `pino(pretty())`, with `pretty({ sync: true })` for synchronous output. Source: https://github.com/pinojs/pino-pretty/blob/master/Readme.md
- pino's docs show the `transport: { target: 'pino-pretty' }` form (https://github.com/pinojs/pino/blob/main/docs/pretty.md). A transport needs a worker thread, which is fine under `vite dev` (no bundling of the server) but must not reach the production bundle.
- Pattern that keeps one logger: choose the destination on `import.meta.env.DEV` (statically replaced by Vite, so the `pino-pretty` branch is tree-shaken from the build), with `pino-pretty` as a devDependency. In the container, piping (`vite dev | pino-pretty`) also works but every non-JSON line of Vite's output goes through it (to validate how pino-pretty prints them).

## To validate on a real deploy

- How a function's `console.log`, `console.error` and a raw `process.stdout.write` line appear: level shown, request ID attached, JSON parsed or kept as text.
- Which plans get 7-day function log retention; whether Free has Observability (docs say yes, pricing page omits it).
- Real per-line or per-invocation size limit for a modern function's log (docs disagree: 4 KB per invocation vs 700 KB per drain entry).
- That `request.headers.get('x-nf-request-id')` in a TanStack Start middleware equals `getContext().requestId` and the response header; what it is under `vite dev`.
- Whether `NETLIFY` or `LAMBDA_TASK_ROOT` is set at function runtime (decides whether Sentry flushes); the latency the flush adds.
- Sentry server init imported in `src/server.ts` (no `--import`): which errors and spans are still captured; whether `pinoIntegration` works.
- Better Stack as a General HTTP log drain destination (moot without Enterprise).
