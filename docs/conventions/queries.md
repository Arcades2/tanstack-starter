# Queries

## A feature's reads are one `<feature>Queries` object

`domain/<feature>/queries.ts` exports one object, `postQueries`: its `all()`
returns the feature's key prefix, and every other entry is a function that
returns a `queryOptions` whose key starts with `all()`. An entry is a
function even without a parameter (`postQueries.listMine()`); a parameter
goes in the key. Pages use these entries, never a key of their own.

Why: a mutation refreshes everything its feature shows with one prefix, no
page keeps a stale copy under a key nobody invalidates, two posts never share
a cache entry, and adding a parameter later changes no call site's shape.

```ts
// src/domain/posts/queries.ts
export const postQueries = {
  all: () => ["posts"] as const,
  listPublished: () =>
    queryOptions({
      queryKey: [...postQueries.all(), "published"],
      queryFn: () => listPublishedPostsFn(),
    }),
  get: (postId: string) =>
    queryOptions({
      queryKey: [...postQueries.all(), "post", postId],
      queryFn: () => getPostFn({ data: { postId } }),
    }),
};
```

## A feature's writes are one `<feature>Mutations` object

`domain/<feature>/mutations.ts` exports one object, `postMutations`: every
entry is a function that returns a `mutationOptions`, with no
`mutationKey`. A mutation gets a key only when a component other than the
one that runs it reads it through `useMutationState`, and that key is its
own (`["posts", "draft"]`), not built on `postQueries.all()`.

Why: nothing reads a key but `useMutationState`, `useIsMutating` and
`setMutationDefaults`; a key nothing reads is noise, and one built on the
queries' prefix mixes two namespaces.

```ts
// src/domain/posts/mutations.ts
export const postMutations = {
  publish: () =>
    mutationOptions({
      onSettled: refreshPosts, // invalidateQueries({ queryKey: postQueries.all() })
      mutationFn: (input: PostTargetInput) => publishPostFn({ data: input }),
    }),
};

// src/components/post-table.tsx
const publish = useMutation(postMutations.publish());
```

## A mutation refreshes its feature in `onSettled`

Each entry of `<feature>Mutations` refreshes the feature's queries in
`onSettled`, through the `client` of the mutation's context:
`invalidateQueries` for data, `removeQueries` when the data must not be
shown again (the session, after signing in or out).

A mutation whose use case writes on several features refreshes each of them:
`postMutations.close()` invalidates the posts and the comments. Leave one out
only when no page shows what was written there, and say why in
`docs/decisions/queries.md`.

A mutation that changes nothing its feature reads has no `onSettled`:
signing up (the account waits for its email to be verified), asking for the
reset password email, leaving for Google.

Why: success or failure, the server may have changed; the page that called
the mutation does not have to know which queries to refresh.

```ts
onSettled: (_data, _error, _variables, _result, { client }) => {
  client.removeQueries({ queryKey: authQueries.all() });
},
```

## A component reads with `useSuspenseQuery`

A component that shows server data reads it with
`useSuspenseQuery(<feature>Queries.<entry>())`, never from the route
context. The route's `beforeLoad` or loader fills the cache first, with
`queryClient.query({ ...<feature>Queries.<entry>(), staleTime: "static" })`,
so the component finds the data there, already rendered by the server, and
never checks for missing data. `staleTime: "static"` takes the cached data
whenever there is some: navigation never waits for a refetch, which
`useSuspenseQuery` runs in the background once the data is stale.
`ensureQueryData`, `fetchQuery` and `prefetchQuery` are deprecated for
`query()`; the lint refuses them.

Why: the route context is computed when the route loads and ignores
`invalidateQueries`: the user's name in the sidebar would stay the old one
after the profile saves the new one. `useSuspenseQuery` types the data as
present, and throws only when the query has no data yet: a refetch that
fails after a mutation keeps the data on screen instead of breaking the
page.

```tsx
// src/components/post-list.tsx
const { data: posts } = useSuspenseQuery(postQueries.listPublished());
```

Check: `tooling/biome/no-deprecated-query-client.grit`, for the deprecated
methods only.

## Data is fresh for 30 seconds

`src/router.tsx` gives every query a `staleTime` of 30 seconds. An entry sets
its own only when its data needs another: `Number.POSITIVE_INFINITY` for what
never changes while the app is open (`authQueries.methods()`). A mutation does
not wait for it: `invalidateQueries` makes the data stale at once.

Why: `useSuspenseQuery` alone keeps data fresh for 1 second. A page that takes
longer to hydrate would read again what the server just sent, and every return
to the window would read the page's data again.

```ts
// src/domain/auth/queries.ts
methods: () =>
  queryOptions({
    queryKey: [...authQueries.all(), "methods"],
    queryFn: () => getAuthMethodsFn(),
    staleTime: Number.POSITIVE_INFINITY,
  }),
```

## A read the loader does not await sits in a `<QueryBoundary>`

When a route only starts a read
(`void queryClient.query(entry).catch(() => undefined)`, or no preload at
all), the
component that reads it sits in `<QueryBoundary>`
(`src/components/query-boundary.tsx`): it shows a `fallback` while the data
loads and, if the read fails, the error and a retry in the component's
place. A read the loader awaits needs none: its failure is the route's
error page.

Why: without it, the component suspends the whole page and its error
replaces the whole page, for a part the page could do without.

```tsx
// src/components/comment-section.tsx: the route starts reading the comments
// without awaiting them
<QueryBoundary fallback={<Skeleton className="h-24" />}>
  <CommentList postId={postId} />
  <CommentEntry post={post} />
</QueryBoundary>;
```

## A mutation of the session's user refreshes the session

A mutation that changes what the session carries (the user's name) uses
`invalidateQueries` on `authQueries.all()`: better-auth has already
rewritten the session cookie, and the session is read again. A mutation that
ends the session (sign out, sign out everywhere) uses `removeQueries`, so
nothing shows the old user.

A mutation that swaps the session for another user's (starting and stopping an
impersonation) loads the next page with `window.location.assign` instead:
every query in the cache was read as the previous user.

Why: an invalidated query keeps showing its data while it reloads; a removed
one is gone at once.

```ts
updateName: () =>
  mutationOptions({
    onSettled: refreshAuth, // invalidateQueries({ queryKey: authQueries.all() })
    mutationFn: async (input: UpdateNameInput) =>
      unwrap(await authClient.updateUser(input)),
  }),
```

## A read is a server function and a `<feature>Queries` entry

A read server function, in `server-fns.ts`, lists its middlewares (none for
a public read, `optionalAuthMiddleware` when the answer depends on who asks,
`authMiddleware` and `requirePermission` otherwise), validates its input with
a schema of `schemas.ts`, passes `db` to one reader and turns `null` into
`notFound()`.

Why: the handler stays one call, so `server-fns.ts`, which ships to the
browser as RPC stubs, holds no logic.

```ts
// src/domain/posts/server-fns.ts
export const getPostFn = createServerFn()
  .middleware([optionalAuthMiddleware])
  .validator(validate(readPostSchema))
  .handler(async ({ context: { session }, data: { postId } }) => {
    const post = await getReadablePost(db, postId, session?.user.id ?? null);
    if (post === null) {
      throw notFound();
    }
    return post;
  });
```

## A write is a server function and a `<feature>Mutations` entry

The server function, in `server-fns.ts`, is `method: "POST"`, lists
`authMiddleware`, `requirePermission({...})` and `transactionMiddleware` in
that order (`docs/conventions/middleware.md`; acting on one's own data needs no
permission, `docs/conventions/permissions.md`), validates with a schema of
`schemas.ts` and hands `tx`, the user's id and `data` to one service or use
case. Its `<feature>Mutations` entry takes the input of that schema and
calls the function with `{ data }`.

Why: each write has the same gate, the same transaction and one place for
its rule, the service; the component only picks the entry.

```ts
// src/domain/posts/server-fns.ts
export const publishPostFn = createServerFn({ method: "POST" })
  .middleware([
    authMiddleware,
    requirePermission({ post: ["publish"] }),
    transactionMiddleware,
  ])
  .validator(validate(postTargetSchema))
  .handler(({ context: { tx, session }, data }) =>
    publishPost(tx, session.user.id, data),
  );
```

## A write shows at once through the mutation's own state

When the user should see a write before the server answers, the component that
lists the data reads the pending mutations with `useMutationState` and renders
their variables after the query's data, marked as pending. The entry of
`<feature>Mutations` gets an exported key for it. Never write the expected
result into the query cache (`setQueryData` in `onMutate`).

Why: a refused mutation stops being pending and its item goes away by itself,
with no snapshot to restore. `onSettled` returns the invalidation, so the
mutation stays pending until the list has the real row.

```tsx
// src/domain/comments/mutations.ts
export const addCommentKey = ["comments", "add"] as const;

// src/components/comment-list.tsx
const pending = useMutationState({
  filters: { mutationKey: addCommentKey, status: "pending" },
  select: ({ state }) => state.variables as AddCommentInput,
}).filter((comment) => comment.postId === postId);
```
