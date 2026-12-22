# Public pages are cached by the CDN, and every mutation purges them all

On a credit-based Netlify plan the database bills the time it is awake, and one isolated visit keeps it awake for at least 5 minutes. When the credits run out, every site of the team is paused. The reference case is a showcase site: two public pages, edited now and then from a back office. Decided in "Grilling : ISR (cache CDN) des pages publiques et purge après mutation" (#64).

A public page, and the server functions it reads, opt in to Netlify's CDN cache. A visit the CDN serves runs no function, so it does not wake the database. Every committed mutation purges everything cached.

## The rules

- **Opt-in, for two responses.** A page's HTML (`cachedPage` on the route) and a server function's JSON (`cachedRead` in its middlewares), which client-side navigation fetches without the HTML.
- **One guard** (`guardCdnCache`), around the whole handler in `src/server.ts`, outside `paraglideMiddleware`. The opt-ins only leave an internal header; the guard alone writes the headers Netlify reads, so the safety rules are in one place and see the final response. A response that opted in but is not safe to share becomes `no-store`.
- **Signed-in users always reach the function.** The session cookie is part of the cache key, and a response to a request that carries it is never stored.
- **One copy per language.** Paraglide's `Vary: Cookie, Accept-Language`, which Netlify honours, would give nearly every visitor their own copy. The guard replaces it with a `Netlify-Vary` on the locale cookie, the language and the session cookie.
- **Only the CDN keeps a copy.** Browsers revalidate each time, since a purge does not reach them.
- **An expired copy is never served.** There is no `stale-while-revalidate`: on a site with few visits, the first visitor after the expiry may be the only one of the day, and would see an event that is over. They wait for the render instead.
- **One tag for the whole app**, purged in the background by `runInTransaction` after each commit. better-auth writes outside our transactions, so its `databaseHooks` purge after a user is updated or deleted: a cached post shows its author's name, and goes away with its author.

This narrows ADR 0004: purging the cache is no longer an effect that an operation registers through `afterCommit`.

## Considered Options

- **A data cache on the server** (query results in Netlify Blobs or in memory). Rejected: every visit still runs a function, and there is a second place to invalidate.
- **Tags per Feature or per entity.** Rejected: a page shows several Features, and a mutation that forgets a tag leaves an old page with no error. On a site edited now and then, rebuilding a few pages costs nothing.
- **Prerendering at build time.** Rejected: the locale is not in the URL, so a file would exist in one language only, and an edit would need a deploy.
- **Caching everything public by default.** Rejected: a page that depends on who asks would leak by omission.

## Consequences

- An app with constant writes empties its cache constantly: it should not opt in, or should come back to finer tags.
- A cached page awaits all its data, and names the search parameters it reads (`docs/conventions/cache.md`).
- No lint rule holds these for now.
- Netlify refuses to purge a tag more than twice in 5 seconds. A refused purge is tried again once, then logged as an error; until the next mutation, the CDN may then serve old pages.
