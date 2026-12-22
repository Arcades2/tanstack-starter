# Domain

## Each file of `domain/` has a fixed reach

- A reader (`reader.server.ts`) imports no `domain/` file.
- An operation (`operations/<operation>.server.ts`) imports readers, other operations and
  schemas, of any Feature; never `server-fns.ts`, `queries.ts` or
  `mutations.ts`.
- `server-fns.ts` imports its own Feature's operations (as
  `./operations/<operation>.server`), any reader and `middleware/`, never another
  Feature's operation.
- `schemas.ts` is imported by any file of its feature but the reader, and
  by operations of other Features; `queries.ts` and `mutations.ts` import
  `server-fns.ts`.
- Only `domain/auth/mutations.ts` imports `domain/auth/client.ts`, as
  `./client`. Auth's files beyond the fixed names (ADR 0003, ADR 0005) are
  `instance.server.ts`, `errors.ts`, `constants.ts` and `permissions.ts`,
  the last two read by any layer that may import `domain/`.

Why: files of one write can call each other without a cycle (`closePost` →
`writeComment` → `markPostCommented`), and `noImportCycles` catches a real one
(ADR 0006). A server function that needs another Feature's write calls an
operation of its own Feature that composes it.

```ts
// src/domain/comments/operations/write-comment.server.ts
import { markPostCommented } from "@/domain/posts/operations/mark-post-commented.server";
import { getReadablePost } from "@/domain/posts/reader.server";
```

Check: the `src/domain/*` overrides in `biome.jsonc`.

## Readers and operations receive their executor

Readers take `db` or `tx` as a parameter, operations and middlewares take
`tx` (save `refuseSpam`, which touches no database); none imports the global `db`. `server-fns.ts` passes it in.

Why: the caller decides whether the query runs in a transaction.

```ts
export function listComments(executor: Db | Tx, postId: string) { … }
```

Check: the `@/platform/db/client.server` pattern (import name `db`) in the
reader, operation and `middleware/` overrides of `biome.jsonc`.

## Effects outside the database wait for the commit

An operation or a handler that sends an email or calls any outside system
takes `afterCommit` and registers the effect there. The CDN cache is not one of
them: `runInTransaction` purges it after every commit
(`docs/conventions/cache.md`).
Nothing outside the database runs while `tx` is open: no `fetch`, no email,
no `auth.api`.

Why: an effect run before the commit cannot be undone when the transaction
rolls back, and a slow call holds the connection (statements and idle time
are capped at 10 s). A failed effect is logged (`db.after_commit_failed`) and
does not undo the mutation.

```ts
// src/domain/comments/operations/add-comment.server.ts
const { id: commentId } = await writeComment(tx, commenterId, input);
…
afterCommit(async () => {
  const email = await renderCommentAdded({ …, locale });
  await sendEmail({ ...email, to: post.authorEmail, userId: post.authorId });
});
```

## A Feature is five files, and a folder of operations

`domain/<feature>/` holds:

- `reader.server.ts`: the reads;
- `operations/<operation>.server.ts`: one operation, one thing the domain does beyond
  reading (publish a post, refuse spam);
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
src/domain/posts/operations/close-post.server.ts
src/domain/posts/operations/delete-post.server.ts
src/domain/posts/operations/draft-post.server.ts
src/domain/posts/operations/edit-post.server.ts
src/domain/posts/operations/mark-post-commented.server.ts
src/domain/posts/operations/publish-post.server.ts
src/domain/posts/queries.ts
src/domain/posts/reader.server.ts
src/domain/posts/schemas.ts
src/domain/posts/server-fns.ts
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

## An operation is one file, exporting one function named after it

`operations/publish-post.server.ts` exports `publishPost` and nothing else.

A piece two operations of a Feature share is extracted at its second use, not
before. A single plain expression is repeated inline (the `author_id`
condition of `editPost`, `publishPost` and `deletePost`); a piece holding a
rule that could change gets its own file, named after what it does.

Why: the folder lists what the Feature does, and an operation is found from its
name.

```ts
// src/domain/posts/operations/publish-post.server.ts
export async function publishPost(…) { … }
```

Check: none, held by review (Style).

## An operation takes `tx`, the acting user's id, then its validated input

An operation's parameters are `tx`, then `afterCommit` if it registers an
effect, then the id of the user acting, then one input object: the output of
a schema of `schemas.ts`, branded (`v.brand`), so only what went through
`validate` or `v.parse` type-checks. The operation does not validate again;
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

// src/domain/posts/operations/publish-post.server.ts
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
  return orNotFound(published);
}

// a test, the seed
await publishPost(tx, author.id, v.parse(postTargetSchema, { postId }));
```

`now()` is the transaction's start: two writes of one transaction get the
same date.

Three operations leave a parameter out. One whose rule does not depend on who
acts takes no user id: `deleteAnyComment`, gated by `comment:delete-any`. One
that only other operations call takes ids they have already validated, not a
schema's output: `markPostCommented(tx, postId)`. One that asks an outside API
before the write takes no `tx`: `refuseSpam` (last section).

## An operation writes only its own Feature's tables

For another Feature's tables it calls an operation of that Feature, even as
its only caller. Reading other tables is free.

An operation that spans Features lives in the Feature of what the user means
to do, next to its server function: `closePost` writes a comment, and is in
`domain/posts/`. In doubt, it goes to the entity that references the other
one; if none leads, a concept is probably missing and gets its own Feature.

Why: every write on a table is in one folder, so its rules (`markPostCommented`
keeps `updatedAt`) hold whoever calls.

```ts
// src/domain/comments/operations/write-comment.server.ts
await markPostCommented(tx, postId);
```

Check: none, held by review. It is an Invariant (`AGENTS.md`).

## An operation calls itself what makes it safe

An operation that is only safe after another one calls that one, and does not
leave it to its callers. `writeComment` calls `markPostCommented` first,
which locks the post until the commit, so the post cannot close between the
check and the insert. `addComment` and `closePost` just call `writeComment`.

Why: a caller cannot forget a step it does not have to know.

```ts
// src/domain/posts/operations/close-post.server.ts
const comment = await writeComment(
  tx,
  closerId,
  v.parse(addCommentSchema, { postId, body: closingComment }),
);
```

An operation that calls another turns its own input into the other's with
that one's schema, as here.

## A server function calls one operation that writes

What a request writes is composed in an operation, never in the handler. Before
it, only when the write depends on an outside answer, the server function may
call an operation that takes no `tx`: it takes the branded input, calls the
API and throws the `AppError` of a refusal. It also decides what a failed
call means, and logs it. The server function awaits it, then opens the
transaction (`docs/conventions/middleware.md`).

Why: the composition has one home, which the tests and the seed reach too.
With no `tx` in its parameters, the outside call cannot run inside a
transaction by habit, and the integration tests reach its rule with
`mockServer.use(...)`.

```ts
// src/domain/comments/operations/refuse-spam.server.ts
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
