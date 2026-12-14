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
