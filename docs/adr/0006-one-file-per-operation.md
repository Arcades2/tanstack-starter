# One file per operation, instead of services and use cases

Amends [ADR 0002](0002-layered-flat-layout.md), [ADR 0003](0003-domain-layer-auth-and-app-shell.md), [ADR 0004](0004-transaction-per-mutation.md) and [ADR 0005](0005-feature-files-split.md).

ADR 0002 grouped a Feature's writes in `service.server.ts`, refused services calling each other because they end up importing each other in a cycle, and sent every composition to `use-cases/`. The cycle comes from the grouping: `addComment` needs `markPostCommented` and `closePost` needs `writeComment`, so the comments service and the posts service would import each other. Files of one write have no such cycle: `close-post → write-comment → mark-post-commented`. So each write gets its own file in its Feature, and may call the others. `service.server.ts` and `use-cases/` go away.

```
src/domain/<feature>/
  schemas.ts  server-fns.ts  queries.ts  mutations.ts
  reader.server.ts
  operations/
    <operation>.server.ts
```

## Rules

- An **operation** is one thing the domain does beyond reading (publish a post, refuse spam). One file each, exporting one function named after the file. Reads stay grouped in the reader, which imports no `domain/` file, and are not called operations.
- An operation may call readers and other operations, of any Feature.
- An operation writes only its own Feature's tables. For another Feature's, it calls an operation of that Feature, even as its only caller. Reading other tables is free.
- An operation that spans Features lives in the Feature of what the user means to do, next to its server function. In doubt: the entity that references the other one; if none leads, a concept is probably missing and gets its own Feature.
- An operation that is only safe after another one calls that one itself. `writeComment` calls `markPostCommented`, which locks the post until the commit; its callers used to have to do it first.
- A server function calls one operation that writes. Before it, only when an external answer is needed, it may call an operation that takes no `tx` (`refuseSpam`).
- Inside a Feature, a piece is extracted at its second use, not before: a single plain expression is repeated inline, a piece holding a rule that could change gets its own file.

The signatures of ADR 0004 do not change.

## Considered Options

- **Keeping services and use cases.** Rejected: whether a write is a service or a use case depends on how many Features it touches, not on what it does, so it moves folder when that changes; and a use case could not call another, so `addComment` and `closePost` each had to know that `markPostCommented` comes before `writeComment`.
- **Operations at the root of the Feature.** Rejected: they drown the five fixed files, more so as the Feature grows.
- **Grouped services that may call each other.** Rejected: they import each other in a cycle, as ADR 0002 said.

## Consequences

- No folder lists the writes that span Features any more.
- A Feature with 20 writes has 20 files.
- `noImportCycles` catches a real cycle between operations.
- In `biome.jsonc`, one override covers `src/domain/*/operations/`: an operation imports no `server-fns`, `queries`, `mutations`, nor the global `db`. `server-fns.ts` imports only its own Feature's operations, as `./operations/<operation>.server`, and any reader.
- Not tooled: one export named after the file (Style), and writing only its own Feature's tables (Invariant).
