# Domain

## Each file of `domain/` has a fixed reach

- A reader (`reader.server.ts`) imports no `domain/` file.
- A service (`service.server.ts`) imports readers, never another service.
- A use case (`use-cases/<action>.server.ts`) imports services and readers,
  never another use case.
- `api.ts` imports its own feature's reader and service (as `./reader.server`,
  `./service.server`), any reader, use cases and `middleware/`, never another
  feature's service.
- Only `domain/auth/api.ts` imports `domain/auth/client.ts`, as `./client`.

Why: writes on two features go through one use case, so they run in one
transaction and the composition has one home.

```ts
// src/domain/comments/service.server.ts
import { getPost } from "@/domain/posts/reader.server";
```

Check: the `src/domain/*` overrides in `biome.jsonc`, which also forbid the
sibling (`./`) forms.

## An operation receives its executor

Readers, services and use cases take `db` or `tx` as a parameter, and so do
middlewares; they never import the global `db`. `api.ts` passes it in.

Why: the caller decides whether the operation runs in a transaction.

```ts
export function getPost(executor: Db | Tx, id: string) { … }
```

Check: the `@/platform/db/client` pattern (import name `db`) in the reader,
service, use case and `middleware/` overrides of `biome.jsonc`.
