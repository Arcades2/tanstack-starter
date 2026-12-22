# Imports

## Each layer imports only the layers below it

| A file in                              | may import from                                                               |
| -------------------------------------- | ----------------------------------------------------------------------------- |
| `routes/`                              | `components/`, `hooks/`, `ui/`, `domain/`, `lib/`                             |
| `components/`                          | `hooks/`, `ui/`, `domain/`, `lib/`                                            |
| `hooks/`                               | `ui/`, `domain/`, `lib/`                                                      |
| `domain/`                              | `middleware/`, `emails/`, `platform/`, `lib/`                                 |
| `middleware/`                          | `domain/auth/instance.server`, `domain/auth/permissions`, `platform/`, `lib/` |
| `emails/`, `ui/`, `platform/`          | `lib/`                                                                        |
| `lib/`                                 | no other layer of `src/`                                                      |
| `mocks/`                               | `platform/`, `lib/`                                                           |
| `start.ts`, `router.tsx`, `client.tsx` | `middleware/`, `platform/`, `lib/`, `ui/`, the components Start mounts        |
| `server.ts`                            | the same, plus `mocks/`                                                       |
| `src/test/`                            | anything                                                                      |

Only tests import `src/test/`; only `server.ts` and tests import `mocks/`.
Paraglide's generated modules (`@/paraglide/messages`, `@/paraglide/runtime`)
are importable from every layer.

Why: a dependency that points up (a `ui/` primitive reaching the domain) ties
generic code to one screen and opens import cycles.

```ts
// src/components/post-list.tsx
import { postQueries } from "@/domain/posts/queries";
```

Check: `noRestrictedImports` overrides in `biome.jsonc`, one per layer. An
override replaces the rule's options instead of merging them, so each one lists
every pattern its files need.

## Relative imports reach siblings only

Import a file of the same folder as `./name`; anything else goes through `@/`.
One exception: `server-fns.ts` imports its own Feature's operations as
`./operations/<operation>.server`, so that `@/domain/*/operations/` can be
refused there (`docs/conventions/domain.md`).

Why: the layer rules match `@/` paths, so `../` would walk past them.

```ts
import { listComments } from "./reader.server";
import { useTheme } from "@/lib/theme";
```

Check: `tooling/biome/sibling-relative-imports.grit`.

## The Core never imports the Example

A Core file never imports a file named after `post` or `comment`, by `@/` or
by `./`.

Why: `setup-derived-app` deletes the Example, and the Core must still build.

```ts
// src/components/app-nav.tsx: links to the Example by URL, never by import
{ to: "/my-posts", label: m.posts_nav, icon: NewspaperIcon },
```

Check: `tooling/biome/core-imports-no-example.grit`, run on every `src/` file
whose path has no part naming a post or a comment, alone or joined by a dash
(`posts/`, `my-posts/`, `post-editor/`, `post-table.tsx`): a Core file's
path never names one.

## Validation uses Valibot

Never import `zod`.

Why: one schema library; better-auth pulls zod in, so nothing else would stop
the import.

```ts
import * as v from "valibot";
```

Check: `tooling/biome/no-zod.grit`.
