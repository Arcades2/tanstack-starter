# Imports

## Each layer imports only the layers below it

| A file in                             | may import from                                                                      |
| ------------------------------------- | ------------------------------------------------------------------------------------ |
| `routes/`                             | `components/`, `hooks/`, `ui/`, `domain/`, `lib/`                                    |
| `components/`                         | `hooks/`, `ui/`, `domain/`, `lib/`                                                   |
| `hooks/`                              | `ui/`, `domain/`, `lib/`                                                             |
| `domain/`                             | `middleware/`, `emails/`, `platform/`, `lib/`                                        |
| `middleware/`                         | `domain/auth/instance.server`, `domain/auth/permissions`, `platform/`, `lib/`        |
| `emails/`, `ui/`, `platform/`         | `lib/`                                                                               |
| `lib/`                                | no other layer of `src/`                                                             |
| `mocks/`                              | `platform/`, `lib/`                                                                  |
| `start.ts`, `server.ts`, `router.tsx` | `middleware/`, `platform/`, `mocks/`, `lib/`, `ui/`, and the components Start mounts |
| `src/test/`, `*.test.ts`              | anything                                                                             |

Only tests import `src/test/`; only `server.ts`, `start.ts`, `router.tsx` and
tests import `mocks/`. Paraglide's generated messages are importable from every
layer.

Why: a dependency that points up (a `ui/` primitive reaching the domain) ties
generic code to one screen and opens import cycles.

```ts
// src/components/post-card.tsx
import { postQueryOptions } from "@/domain/posts/api";
```

Check: `noRestrictedImports` overrides in `biome.jsonc`, one per layer. An
override replaces the rule's options instead of merging them, so each one lists
every pattern its files need.

## Inside `domain/`, each file has a fixed reach

- A reader (`reader.server.ts`) imports no `domain/` file.
- A service (`service.server.ts`) imports readers, never another service.
- A use case (`use-cases/<action>.server.ts`) imports services and readers,
  never another use case.
- `api.ts` imports its own feature's reader and service (as `./reader.server`,
  `./service.server`), any reader, use cases and `middleware/`, never another
  feature's service.
- Readers, services and use cases receive their executor (`db` or `tx`); only
  `api.ts` and `platform/db/transaction.ts` import the global `db`.
- Only `domain/auth/api.ts` imports `domain/auth/client.ts`.

Why: writes on two features go through one use case, so they run in one
transaction and the composition has one home.

```ts
// src/domain/comments/service.server.ts
import { getPost } from "@/domain/posts/reader.server";
```

Check: the `src/domain/*` overrides in `biome.jsonc`.

## Relative imports reach siblings only

Import a file of the same folder as `./name`; anything else goes through `@/`.

Why: the layer rules match `@/` paths, so `../` would walk past them.

```ts
import { getPost } from "./reader.server";
```

Check: `tooling/biome/sibling-relative-imports.grit`.

## A component folder is imported through its `index.ts`

`@/components/post-editor` is the folder's only entry; `@/components/post-editor/form`
is not importable from outside. `index.ts` is the one barrel file allowed.

Why: the subcomponents make no sense without their parent, so the folder hides
them.

Check: `noRestrictedImports` (`@/components/*/*`) and `noBarrelFile`, off only
for `src/components/*/index.ts`, in `biome.jsonc`.

## The Core never imports the Example

A Core file never imports a file named after `post` or `comment`.

Why: `setup-derived-app` deletes the Example, and the Core must still build.

Check: `tooling/biome/core-imports-no-example.grit`, run on every `src/` file
whose path has no `post`/`comment` part.

## Validation uses Valibot

Never import `zod`.

Why: one schema library; better-auth pulls zod in, so nothing else would stop
the import.

Check: `tooling/biome/no-zod.grit`.
