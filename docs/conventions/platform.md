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
`src/platform/env.server.ts` and the root `*.config.ts` files. The `.server`
suffix makes Start refuse the module in a client bundle.

## The deploy context is frozen at build time

Netlify sets `CONTEXT` during the build only, and `NODE_ENV` is always
`"production"` in a build. `vite.config.ts` freezes `CONTEXT` into the bundle
as `process.env.NETLIFY_CONTEXT`; read it as `env.NETLIFY_CONTEXT`, or
`isProduction`. Treat any other value, absent included, as not production.

Why: the runtime cannot tell a deploy preview from production otherwise, and
failing closed keeps previews out of search engines and mocks out of
production.

```ts
if (!isProduction) {
  setResponseHeader("X-Robots-Tag", "noindex");
}
```
