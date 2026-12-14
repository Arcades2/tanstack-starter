# Domain

## Each file of `domain/` has a fixed reach

- A reader (`reader.server.ts`) imports no `domain/` file.
- A service (`service.server.ts`) imports readers, never another service.
- A use case (`use-cases/<action>.server.ts`) imports services, readers and
  schemas, never another use case.
- `server-fns.ts` imports its own feature's reader and service (as
  `./reader.server`, `./service.server`), any reader, use cases and
  `middleware/`, never another feature's service.
- `schemas.ts` is imported by any file of its feature but the reader, and
  by use cases; `queries.ts` and `mutations.ts` import `server-fns.ts`.
- Only `domain/auth/mutations.ts` imports `domain/auth/client.ts`, as
  `./client`. Auth's files beyond the fixed names (ADR 0003, ADR 0005) are
  `instance.server.ts`, `errors.ts`, `constants.ts` and `permissions.ts`,
  the last two read by any layer that may import `domain/`.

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
middlewares; they never import the global `db`. `server-fns.ts` passes it in.

Why: the caller decides whether the operation runs in a transaction.

```ts
export function getPost(executor: Db | Tx, id: string) { … }
```

Check: the `@/platform/db/client.server` pattern (import name `db`) in the reader,
service, use case and `middleware/` overrides of `biome.jsonc`.

## Effects outside the database wait for the commit

A service, a use case or a handler that sends an email, purges a cache or
calls any outside system takes `afterCommit` and registers the effect there.
Nothing outside the database runs while `tx` is open: no `fetch`, no email,
no `auth.api`.

Why: an effect run before the commit cannot be undone when the transaction
rolls back, and a slow call holds the connection (statements and idle time
are capped at 10 s). A failed effect is logged (`db.after_commit_failed`) and
does not undo the mutation.

```ts
export async function publishPost(tx: Tx, afterCommit: AfterCommit, …) {
  const post = await updatePost(tx, …);
  afterCommit(() => notifyFollowers(post.id));
  return post;
}
```

## A Feature is a folder of six files

`domain/<feature>/` holds:

- `reader.server.ts`: the reads;
- `service.server.ts`: the writes on the Feature;
- `schemas.ts`: the Valibot schemas of what the server functions take, and
  the constants they share with the forms;
- `server-fns.ts`: the server functions, and the types of what they return;
- `queries.ts`: `<feature>Queries`, the key prefix and every `queryOptions`;
- `mutations.ts`: `<feature>Mutations`, every `mutationOptions`.

Components import `queries.ts`, `mutations.ts`, and types or constants from
the others. A query that crosses Features lives with its main entity
(`getPostWithComments` in `domain/posts/`).

Why: each file has one reach (above) and one reason to change, so where a
line goes follows from what it does.

```
src/domain/posts/mutations.ts
src/domain/posts/queries.ts
src/domain/posts/reader.server.ts
src/domain/posts/schemas.ts
src/domain/posts/server-fns.ts
src/domain/posts/service.server.ts
```

## A reader returns `null` for whatever the caller may not see

A reader takes its executor, then the ids it needs, and returns the row or
`null`. What the caller may not see is filtered in the query, so it comes
back `null` like a missing row: another author's draft, and an id from a URL
that is no UUID, which Postgres would refuse to cast.

Why: the caller turns every `null` into `notFound()`, and a resource the user
may not see must look absent (`docs/conventions/errors.md`).

```ts
export async function getReadablePost(
  executor: Db | Tx,
  id: string,
  readerId: string | null,
) {
  if (!v.is(postIdSchema, id)) {
    return null;
  }
  …
  return found ?? null;
}
```

## A service takes `tx`, the acting user's id, then its validated input

A service's parameters are `tx`, then `afterCommit` if it registers an
effect, then the id of the user acting, then one input object: the output of
a schema of `schemas.ts`, branded (`v.brand`), so only what went through
`validate` or `v.parse` type-checks. The service does not validate again;
its input type is `v.InferOutput` of that schema, never written by hand. It
writes with a condition that holds the rule (`where id = … and author_id =
…`) and throws `AppError("NOT_FOUND")` when no row matched: the target is
gone, or is not the user's.

Why: validation happens once, at each way in (a server function, an API
route, the seed), and the brand makes the compiler check that it happened.
The condition and the write are one statement, so no other request can slip
between a check and the write; and the input object is the server function's
`data`, passed as is.

```ts
// src/domain/posts/schemas.ts
export const postTargetSchema = v.pipe(
  v.object({ postId: v.pipe(v.string(), v.uuid()) }),
  v.brand("PostTarget"),
);
export type PostTarget = v.InferOutput<typeof postTargetSchema>;

// src/domain/posts/service.server.ts
export async function publishPost(
  tx: Tx,
  authorId: string,
  { postId }: PostTarget,
) {
  const [published] = await tx
    .update(post)
    .set({ publishedAt: sql`coalesce(${post.publishedAt}, now())` })
    .where(and(eq(post.id, postId), eq(post.authorId, authorId)))
    .returning();
  if (published === undefined) {
    throw new AppError("NOT_FOUND");
  }
  return published;
}

// a test, the seed
await publishPost(tx, author.id, v.parse(postTargetSchema, { postId }));
```

`now()` is the transaction's start: two writes of one transaction get the
same date.

## Decisions held by the code

What the code does that its names cannot say, by file.

- `src/platform/db/schema/posts.ts`: a post is a draft until `publishedAt`
  is set; only its author sees a draft. Deleting the author deletes their
  posts.
- `src/domain/posts/schemas.ts`: `readPostSchema` takes any string: an id
  from a URL that is no UUID is a missing post (the reader returns `null`),
  not an invalid input.
- `src/domain/posts/service.server.ts`: a published post keeps its first
  publication date when published again.
