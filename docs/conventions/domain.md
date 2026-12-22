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
  by use cases; `queries.ts` and `mutations.ts` import `server-fns.ts`, and
  `mutations.ts` any feature's `queries.ts`, to refresh it.
- Only `domain/auth/mutations.ts` imports `domain/auth/client.ts`, as
  `./client`. Auth's files beyond the fixed names (ADR 0003, ADR 0005) are
  `instance.server.ts`, `errors.ts`, `constants.ts` and `permissions.ts`,
  the last two read by any layer that may import `domain/`.

Why: writes on two features go through one use case, so they run in one
transaction and the composition has one home.

```ts
// src/domain/comments/service.server.ts
import { getReadablePost } from "@/domain/posts/reader.server";
```

Check: the `src/domain/*` overrides in `biome.jsonc`, which also forbid the
sibling (`./`) forms.

## An operation receives its executor

Readers, services and use cases take `db` or `tx` as a parameter, and so do
middlewares; they never import the global `db`. `server-fns.ts` passes it in.

Why: the caller decides whether the operation runs in a transaction.

```ts
export function listComments(executor: Db | Tx, postId: string) { … }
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
// src/domain/use-cases/add-comment.server.ts
const { id: commentId } = await writeComment(tx, commenterId, input);
…
afterCommit(async () => {
  const email = await renderCommentAdded({ …, locale });
  await sendEmail({ ...email, to: post.authorEmail, userId: post.authorId });
});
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
(`getPostForEmail`, which joins the author, in `domain/posts/`).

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
…`) and returns its row through `orNotFound` (`@/lib/or-not-found`), which
throws `AppError("NOT_FOUND")` when none matched: the target is gone, or is
not the user's.

Why: validation happens once, at each way in (a server function, an API
route, the seed), and the brand makes the compiler check that it happened.
The condition and the write are one statement, so no other request can slip
between a check and the write; and the input object is the server function's
`data`, passed as is.

```ts
// src/domain/posts/schemas.ts
export const postTargetSchema = v.pipe(
  v.object(postTargetEntries()),
  v.brand("PostTarget"),
);
export type PostTarget = v.InferOutput<typeof postTargetSchema>;

function postTargetEntries() {
  return { postId: v.pipe(v.string(), v.uuid()) };
}

// src/domain/posts/service.server.ts
export async function publishPost(
  tx: Tx,
  authorId: string,
  { postId }: PostTarget,
) {
  const [published] = await tx
    .update(post)
    .set({ publishedAt: sql`coalesce(${post.publishedAt}, now())` })
    .where(authored(postId, authorId))
    .returning();
  return orNotFound(published);
}

function authored(postId: string, authorId: string) {
  return and(eq(post.id, postId), eq(post.authorId, authorId));
}

// a test, the seed
await publishPost(tx, author.id, v.parse(postTargetSchema, { postId }));
```

`now()` is the transaction's start: two writes of one transaction get the
same date.

Two services leave a parameter out. One whose rule does not depend on who acts
takes no user id: `deleteAnyComment`, gated by `comment:delete-any`. One that
only a use case calls takes ids of what the use case has already validated, not
a schema's output: `markPostCommented(tx, postId)`.

## A use case writes on several Features in one transaction

A write that touches two Features is `domain/use-cases/<action>.server.ts`,
with a service's parameters: `tx`, `afterCommit`, the acting user's id, the
branded input. It calls the services of each Feature and registers the effects.
The server function of the main Feature calls it.

Why: both writes commit or roll back together, and neither service knows the
other Feature's writes.

```ts
// src/domain/use-cases/add-comment.server.ts
await markPostCommented(tx, input.postId);
const { id: commentId } = await writeComment(tx, commenterId, input);
…
afterCommit(() => log.info("comments.comment_added", { postId, commentId }));
```

Write first on the row the others depend on: `markPostCommented` locks the
post until the commit, so it cannot close between the check in `writeComment`
and the insert.

A use case never calls another one. When it repeats a write of another
(`closePost` writes a comment too), it composes the same services, and turns
its own input into theirs with their schema:

```ts
// src/domain/use-cases/close-post.server.ts
await markPostCommented(tx, postId);
await writeComment(
  tx,
  closerId,
  v.parse(addCommentSchema, { postId, body: closingComment }),
);
await markPostClosed(tx, postId);
```

## An external call before a write is a service function without `tx`

When the write depends on an outside answer, the service exports a function
that takes the branded input and no `tx`, calls the API and throws the
`AppError` of a refusal. It also decides what a failed call means, and logs
it. The server function awaits it, then opens the transaction
(`docs/conventions/middleware.md`).

Why: with no `tx` in its parameters, it cannot run inside a transaction by
habit, and the integration tests reach its rule with `mockServer.use(...)`.

```ts
// src/domain/comments/service.server.ts
export async function refuseSpam({ postId, body }: AddComment) {
  const spam = await isSpam(body).catch(() => {
    log.warn("comments.spam_check_failed", { postId });
    return false;
  });
  if (spam) {
    throw new AppError("comments_error_spam");
  }
}
```
