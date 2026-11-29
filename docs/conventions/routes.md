# Routes

## A page lives under its layout route

Public pages go under `src/routes/_public/`, so the public layout wraps them
without adding a segment to the URL.

Why: the layout (header, footer) comes from the folder, so a
page cannot forget it.

```
src/routes/__root.tsx          document shell
src/routes/_public.tsx         public layout
src/routes/_public/index.tsx   "/"
```

## Route files follow TanStack Router names

Files in `src/routes/` use the router's file naming (`__root.tsx`, `_public.tsx`,
`$postId.tsx`); everywhere else, file names are kebab-case.

Why: the router derives the URL tree from file names, so they cannot be
kebab-case.

Check: `useFilenamingConvention` in `biome.json`, turned off for `src/routes/**`.

## `routeTree.gen.ts` is generated and committed

The router plugin rewrites `src/routeTree.gen.ts` on `make dev` and
`make build`. Commit it with the route change, never edit it by hand.

Why: the typecheck reads it, so a fresh clone must typecheck before any build.

Check: excluded from Biome in `biome.json` (`files.includes`).
