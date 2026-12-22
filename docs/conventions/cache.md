# CDN cache

A visit served by Netlify's CDN does not wake the database, which bills the
time it is awake (`docs/adr/0007-cdn-cache-purged-by-every-mutation.md`).

## A public page and its reads each opt in

Give the route `cachedPage(lifetime)`, and `cachedRead(lifetime)` to every
server function its loader calls. Opt in only what every visitor sees the same,
never a read that lists `authMiddleware` or `optionalAuthMiddleware`. Leave the
headers to `guardCdnCache`, which refuses a signed-in user, an error or a cookie.

- `until-edited` (30 days): changes only when someone edits it.
- `until-midnight` (of `siteConfig.timeZone`): depends on today's date. The
  query compares dates, never the browser.

Why: the first visit fetches the HTML, a click inside the app only the JSON.
An expired copy is never served: the next visitor waits for a new one.

```ts
// src/routes/_public/posts/index.tsx
headers: cachedPage("until-edited"),

// src/domain/posts/server-fns.ts
export const listPublishedPostsFn = createServerFn()
  .middleware([cachedRead("until-edited")])
  .handler(() => listPublishedPosts(db));
```

## A cached page names its search parameters, awaits its data, dates in full

- It names the search parameters it reads; the others are ignored
  (`?fbclid=…`). A server function varies on its whole input by itself.
- Its loader awaits every read: no `<QueryBoundary>`.
- It writes dates with `formatDate`, never `formatRelative`.

Why: without `page` in `search`, every page number shows page 1. A streamed
part that fails is cached with a 200. "2 hours ago" is read days later.

```ts
headers: cachedPage("until-edited", { search: ["page"] }),
```

## A write purges everything by itself

`runInTransaction` purges after each commit, better-auth after a user is
updated or deleted. Only a write outside both calls `purgeCdnCache`
(`@/platform/cdn-cache.server`). Locally it does nothing.

Why: a hand-kept list of pages to purge misses one sooner or later.
