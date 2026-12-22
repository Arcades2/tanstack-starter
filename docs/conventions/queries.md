# Queries

## A feature's reads are one `<feature>Queries` object

`domain/<feature>/queries.ts` exports one object, `postQueries`: its `all()`
returns the feature's key prefix, and every other entry is a function that
returns a `queryOptions` whose key starts with `all()`. An entry is a
function even without a parameter (`postQueries.listMine()`); a parameter
goes in the key. Pages use these entries, never a key of their own.

Why: the prefix names a Feature's queries as one group, two posts never share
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
      mutationFn: (input: PostTargetInput) => publishPostFn({ data: input }),
    }),
};

// src/components/post-table.tsx
const publish = useMutation(postMutations.publish());
```

## Every mutation refreshes everything

The `MutationCache` of `src/router.tsx` invalidates every query once a mutation
settles, whether it succeeded or failed. An entry of `<feature>Mutations` names
no query to refresh.

An entry that needs something else once it succeeds says so in its `meta`:
`queries: "remove"` empties the cache (the next section), `queries: "keep"`
leaves it alone, for a mutation that leaves the app for another document.

Why: a list of queries to refresh, kept by hand, misses one sooner or later,
and the page then shows old data without an error. It costs little: only the
queries on screen are read again at once, the others when a page next shows
them.

```ts
// src/domain/posts/mutations.ts: nothing about queries
publish: () =>
  mutationOptions({
    mutationFn: (input: PostTargetInput) => publishPostFn({ data: input }),
  }),
```

The refresh is awaited: a mutation stays pending until the queries on screen
are up to date, and the component that ran it may be gone by then (the button
of a deleted row). Outside a form, which confirms after `mutateAsync`
(`docs/conventions/forms.md`), confirm in `onSuccess` of the options of
`useMutation`, not of `mutate`, whose callbacks an unmounted component never gets. Only what must
come after the cache has changed, like leaving the page after signing out, goes
in `mutate`.

```tsx
// src/components/post-delete-button.tsx
const deletePost = useMutation({
  ...postMutations.delete(),
  onSuccess: () => toast.success(m.posts_deleted({ title: post.title })),
});
```

What a user is typing must survive a refresh: a component that changes with
the data keeps an open form that holds text (`src/components/comment-form.tsx`).

A failing read would hold the mutation too, so a query is tried again once
only, and never when the server answered with an error the app expects.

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

## A mutation that changes who is signed in empties the cache

A mutation that starts or ends a session (sign in, sign out, sign out
everywhere, reset the password) has `meta: { queries: "remove" }`: every query
goes once it succeeds. One that
only changes the user (their name) has none: better-auth has already rewritten
the session cookie, and the session is read again with the rest.

A mutation that swaps the session for another user's (starting and stopping an
impersonation) loads the next page with `window.location.assign` instead, with
`meta: { queries: "keep" }` so the page being left is not read as the new user:
every query in the cache was read as the previous user.

Why: an invalidated query keeps showing its data while it reloads, so the next
user would see the previous one's; a removed one is gone at once.

```ts
// src/domain/auth/mutations.ts
signOut: () =>
  mutationOptions({
    meta: { queries: "remove" },
    mutationFn: async () => unwrap(await authClient.signOut()),
  }),
```

## A read is a server function and a `<feature>Queries` entry

A read server function, in `server-fns.ts`, lists its middlewares (none for
a public read, `cachedRead` when the CDN may keep it (`docs/conventions/cache.md`),
`optionalAuthMiddleware` when the answer depends on who asks,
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
`schemas.ts` and hands `tx`, the user's id and `data` to one
operation. Its `<feature>Mutations` entry takes the input of that schema and
calls the function with `{ data }`.

Why: each write has the same gate, the same transaction and one place for
its rule, the operation; the component only picks the entry.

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
with no snapshot to restore. The refresh is awaited, so the
mutation stays pending until the list has the real row. It may stay pending a
little longer, while other queries reload, so the list leaves out a pending
item it already shows.

```tsx
// src/domain/comments/mutations.ts
export const addCommentKey = ["comments", "add"] as const;

// src/components/comment-list.tsx
const pending = useMutationState({
  filters: { mutationKey: addCommentKey, status: "pending" },
  select: ({ state }) => ({
    ...(state.variables as AddCommentInput),
    submittedAt: state.submittedAt,
  }),
}).filter((comment) => comment.postId === postId);
```
