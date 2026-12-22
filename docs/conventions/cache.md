# CDN cache

A visit served by Netlify's CDN runs no function and never wakes the database,
which bills the time it is awake. Why it works this way:
`docs/adr/0007-cdn-cache-purged-by-every-mutation.md`.

## A page and its read each opt in

Nothing is cached unless it asks. Give the route
`headers: cachedPage(lifetime)` (`@/lib/cdn-cache`), and list
`cachedRead(lifetime)` (`@/middleware/cached-read`) on every server function its
loader calls. Only what every visitor sees the same may opt in: a read that
lists `authMiddleware` or `optionalAuthMiddleware` never does.

Why: the page's HTML and the server function's JSON are two responses. The
first visit fetches the HTML, a click inside the app only the JSON: with one of
them left out, half of the visits still wake the database.

```ts
// src/routes/_public/posts/index.tsx
export const Route = createFileRoute("/_public/posts/")({
  headers: cachedPage("until-edited"),
  …
});

// src/domain/posts/server-fns.ts
export const listPublishedPostsFn = createServerFn()
  .middleware([cachedRead("until-edited")])
  .handler(() => listPublishedPosts(db));
```

`guardCdnCache` (`src/middleware/cdn-cache.server.ts`) turns the opt-in into
headers. It caches only a 200 that sets no cookie, to a `GET` without a session
cookie and, for a server function, with the `x-tsr-serverFn` header the client
sends; any other response that opted in is `no-store`. So a signed-in user
always reaches the function, and sees their own writes at once. Never write
`Netlify-CDN-Cache-Control` by hand: it would skip the guard.

Check: none, held by review.

## The lifetime says what makes the data old

- `until-edited`: 30 days. For data that changes only when someone edits it;
  the purge refreshes it.
- `until-midnight`: until the next midnight of `siteConfig.timeZone`. For what
  depends on today's date (the upcoming events). The query compares with the
  date on the server; the browser never filters out what is over.

Once it expires, the first visitor still gets the old response while it is
rebuilt, and the next one gets the new one.

Why: a duration in seconds, chosen page by page, says neither why it is that
long nor what happens at midnight.

```ts
headers: cachedPage("until-midnight"),
```

## A cached page names the search parameters it reads

A cached page ignores the query string. One that reads a search parameter names
it in `search`. A server function needs nothing: it always varies on its whole
query string, which holds its input.

Why: otherwise each `?fbclid=…` would render the page again. But a paginated
page that forgets `page` shows page 1 everywhere.

```ts
headers: cachedPage("until-edited", { search: ["page"] }),
```

## A cached page awaits all its data

Its loader awaits every read. A page that streams a part of itself
(`<QueryBoundary>`, `docs/conventions/queries.md`) is not cached, like
`/posts/$postId` and its comments.

Why: the 200 is sent before the streamed part is known. If that part fails, the
CDN keeps the failure for everyone.

```ts
loader: ({ context }) =>
  context.queryClient.query({
    ...postQueries.listPublished(),
    staleTime: "static",
  }),
```

## A cached page shows no relative date

Write a date with `formatDate`, never `formatRelative`, on a cached page.

Why: "2 hours ago" is true when the page is rendered, not when it is read,
days later.

```tsx
// ❌
formatRelative(post.publishedAt);
// ✅
formatDate(post.publishedAt, "long");
```

## A write purges everything, without being asked

`runInTransaction` purges everything cached after each commit, and better-auth
after it updates or deletes a user. An operation does nothing. A write outside
both (a script, another service) calls `purgeCdnCache`
(`@/platform/cdn-cache.server`) itself.

Why: a list of pages to purge, kept by hand, misses one sooner or later. The
next visit to each page rebuilds it, which a site that is edited now and then
does not notice.

A purge that Netlify refuses (more than two in 5 seconds) is tried again once,
6 seconds later, then logged as `cache.purge_failed`. Locally the headers are
sent, but nothing applies them and the purge does nothing.

```ts
// src/domain/posts/operations/publish-post.server.ts: nothing about the cache
```
