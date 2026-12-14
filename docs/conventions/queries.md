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
