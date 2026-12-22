# A Feature's `api.ts` splits into four files

Amended by [ADR 0006](0006-one-file-per-operation.md): `service.server.ts` becomes one file per operation.

Amends [ADR 0002](0002-layered-flat-layout.md), [ADR 0003](0003-domain-layer-auth-and-app-shell.md) and the decision
of issue #20.

ADR 0003 gave each Feature `api.ts`, holding its query keys, Valibot schemas,
server functions, `queryOptions` and `mutationOptions`. The first Feature of
the Example showed the file mixing five concerns, each changing for its own
reason. It becomes four files:

```
src/domain/<feature>/
  schemas.ts        the schemas the server functions validate with, their types, shared constants
  server-fns.ts     the server functions, and the types of what they return
  queries.ts        <feature>Queries: all() and one queryOptions per read
  mutations.ts      <feature>Mutations: one mutationOptions per write
  reader.server.ts
  service.server.ts
```

`<feature>Queries` and `<feature>Mutations` are objects of functions
(`postQueries.get(postId)`, `postMutations.publish()`), the query key
factory pattern. Mutations take no `mutationKey` unless a component reads
them through `useMutationState`.

## Auth

`domain/auth/` follows the same split. What `api.ts` held beside it moves:

- `signedInHome` and `usersPageSize` join `passwordMinLength` in
  `constants.ts` (formerly `rules.ts`);
- `roleNames` and `requirePagePermission` go to `permissions.ts`;
- `googleSignInErrorMessage` goes to `errors.ts`;
- only `mutations.ts` imports `client.ts`.

## Considered Options

- **`rpc.ts` for the server functions.** Rejected: "server function" is the
  glossary's word, and a second word for the same thing splits the
  vocabulary.
- **Keeping `api.ts`.** Rejected: see above.

## Consequences

- The `biome.jsonc` overrides that named `api.ts` name `server-fns.ts`,
  `queries.ts` and `mutations.ts`.
- A service imports `schemas.ts` for its input types, never `server-fns.ts`,
  `queries.ts` or `mutations.ts`.
