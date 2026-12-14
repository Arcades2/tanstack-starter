# Queries

## Query keys start with their feature

A feature's `api.ts` exports its key prefix (`authQueryKey = ["auth"]`) and
builds every `queryOptions` and `mutationOptions` key on it:
`[...authQueryKey, "session"]`. Pages use these options, never a key of their
own.

Why: a mutation can then refresh everything its feature shows with one
prefix, and no page keeps a stale copy under a key nobody invalidates.

```ts
export const sessionQueryOptions = queryOptions({
  queryKey: [...authQueryKey, "session"],
  queryFn: () => getSessionFn(),
});
```

## A mutation refreshes its feature in `onSettled`

`mutationOptions` in `api.ts` refresh the feature's queries in `onSettled`,
through the `client` of the mutation's context: `invalidateQueries` for
data, `removeQueries` when the data must not be shown again (the session,
after signing in or out).

Why: success or failure, the server may have changed; the page that called
the mutation does not have to know which queries to refresh.

```ts
onSettled: (_data, _error, _variables, _result, { client }) => {
  client.removeQueries({ queryKey: authQueryKey });
},
```

## What a mutation can change on screen is read with `useQuery`

A component that shows data a mutation can change while it is on screen
reads it with `useQuery(<options>)` of the feature's `api.ts`, never from the
route context. The route's `beforeLoad` or loader fills the cache first
(`ensureQueryData`), so the component finds the data there, already rendered
by the server.

Why: the route context is computed when the route loads and ignores
`invalidateQueries`. The user's name in the sidebar would stay the old one
after the profile saves the new one.

```tsx
// src/components/app-user-menu.tsx
const { data: session } = useQuery(sessionQueryOptions);
if (!session) {
  return null;
}
```

## A mutation of the session's user refreshes the session

A mutation that changes what the session carries (the user's name) uses
`invalidateQueries` on `authQueryKey`: better-auth has already rewritten the
session cookie, and the session is read again. A mutation that ends the
session (sign out, sign out everywhere) uses `removeQueries`, so nothing
shows the old user.

Why: an invalidated query keeps showing its data while it reloads; a removed
one is gone at once.

```ts
export const updateNameMutationOptions = mutationOptions({
  mutationKey: [...authQueryKey, "update-name"],
  onSettled: refreshSession, // invalidateQueries({ queryKey: authQueryKey })
  mutationFn: async (input: UpdateNameInput) =>
    unwrap(await authClient.updateUser(input)),
});
```

## A read is a server function, a `queryOptions` and nothing else

A read server function lists its middlewares (none for a public read,
`optionalAuthMiddleware` when the answer depends on who asks,
`authMiddleware` and `requirePermission` otherwise), validates its input,
passes `db` to one reader and turns `null` into `notFound()`. Options that
take a parameter are a function of it, and the parameter goes in the key.

Why: the handler stays one call, so `api.ts`, which ships to the browser as
RPC stubs, holds no logic; and two posts never share a cache entry.

```ts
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

export const postQueryOptions = (postId: string) =>
  queryOptions({
    queryKey: [...postsQueryKey, "post", postId],
    queryFn: () => getPostFn({ data: { postId } }),
  });
```

## A write is a server function and a `mutationOptions`

The server function is `method: "POST"`, lists `authMiddleware`,
`requirePermission({...})` and `transactionMiddleware` in that order
(`docs/conventions/middleware.md`), validates with the server's schema and
hands `tx`, the user's id and `data` to one service or use case. Its
`mutationOptions` takes the output of that schema and calls the function
with `{ data }`.

Why: each write has the same gate, the same transaction and one place for
its rule, the service; the component only picks the options.

```ts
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

export const publishPostMutationOptions = mutationOptions({
  mutationKey: [...postsQueryKey, "publish"],
  onSettled: refreshPosts, // invalidateQueries({ queryKey: postsQueryKey })
  mutationFn: (input: PostTargetInput) => publishPostFn({ data: input }),
});
```
