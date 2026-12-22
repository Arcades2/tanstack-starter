# Routes

## A page lives under its layout route

Public pages go under `src/routes/_public/`, so the public layout wraps them
without adding a segment to the URL.

Why: the layout (header, footer) comes from the folder, so a
page cannot forget it.

```
src/routes/__root.tsx          document shell
src/routes/_public.tsx         public layout
src/routes/_public/index.tsx   "/"
```

## Signed-in pages go under `_protected`, auth pages under `_public/_auth`

A page for signed-in users goes under `src/routes/_protected/`: its
`beforeLoad` sends a visitor to `/sign-in?redirect=<path>`, then back, and
puts `session` in the route context. Sign-in, sign-up and their kin go under
`src/routes/_public/_auth/`, which sends a signed-in user to `signedInHome`
and puts `authMethods` in the route context (whether Google is on).
Both layouts set `robots: noindex`.

Why: the guard comes from the folder. It is a convenience only: a server
function checks the session itself (`authMiddleware`,
`docs/conventions/middleware.md`).

```tsx
// src/routes/_protected/home.tsx
function Home() {
  const { data: session } = useSuspenseQuery(authQueries.session());
  …
}
```

The `session` of the route context is for a `beforeLoad` under `_protected`
(`requirePagePermission(context.session.user, {...})`); a component reads the
query (`docs/conventions/queries.md`).

## Signed-in pages render in the AppShell; the sidebar lists them

`_protected` renders its pages in the `AppShell`
(`src/components/app-shell.tsx`): a sidebar with the app's pages and the
user's menu. A page the sidebar lists gets an entry in `navItems` of
`src/components/app-nav.tsx`, with its message, a lucide icon and the
permissions its page requires, if any: the sidebar hides it from a user
without them. The sidebar starts as the user left it: the loader of `_protected` reads the
`sidebar_state` cookie (`@/lib/sidebar-cookie`), so the server renders it
collapsed or open.

Why: one list orders the pages, and the shell never flashes open then
collapses on reload.

```ts
const navItems: Array<NavItem> = [
  { to: "/home", label: m.ui_nav_home, icon: HouseIcon },
  {
    to: "/my-posts",
    label: m.posts_nav,
    icon: NewspaperIcon,
    permissions: { post: ["create"] },
  },
];
```

## Route files follow TanStack Router names

Files in `src/routes/` use the router's file naming (`__root.tsx`, `_public.tsx`,
`$postId.tsx`); everywhere else, file names are kebab-case.

Why: the router derives the URL tree from file names, so they cannot be
kebab-case.

```
src/routes/_protected/my-posts/$postId.tsx   "/my-posts/:postId"
src/components/post-table.tsx
```

Check: `useFilenamingConvention` in `biome.jsonc`, turned off for `src/routes/**`.

## `routeTree.gen.ts` is generated and committed

The router plugin rewrites `src/routeTree.gen.ts` on `make dev` and
`make build`. Commit it with the route change, never edit it by hand.

Why: the typecheck reads it, so a fresh clone must typecheck before any build.

```sh
git add src/routes src/routeTree.gen.ts
```

## Each page sets its title with `pageTitle`

A page route sets `head: () => ({ meta: [{ title: pageTitle(...) }] })` with
its own message, `<feature>_<page>_title`. The root route sets everything
else (description, Open Graph, theme color, favicon) and the title of the
home page, `siteConfig.name`.

Why: every tab reads "<page> · <app>", and a Derived app renames itself in
`src/lib/site-config.ts` and describes itself in `ui_meta_description`.
Shared links carry the app's name and description, not the page's.

```ts
export const Route = createFileRoute("/_public/posts/")({
  head: () => ({ meta: [{ title: pageTitle(m.posts_list_title()) }] }),
  component: Posts,
});
```

## Errors and missing pages render in the current layout

Do not give a route its own `errorComponent` or `notFoundComponent`: the
router's defaults render the ErrorView inside the layout that matched
(`notFoundMode: 'fuzzy'`), and the root's `notFoundComponent` wraps a URL
that matches no route in the public layout. See `errors.md`.

Why: the user keeps the header and its way back, and every error page looks
the same.

```tsx
// src/routes/__root.tsx, the one exception
notFoundComponent: RootNotFound,
```

## A Feature reads under `_public` and writes under `_protected`

What anyone reads goes under `src/routes/_public/<feature>/`; where a user
writes goes under `src/routes/_protected/`, at another URL, behind a layout
route whose `beforeLoad` calls `requirePagePermission` once for every page
under it.

Why: two layouts cannot serve the same URL, and a guard on the layout route
cannot be forgotten by a page added under it.

```
src/routes/_public/posts/index.tsx        "/posts"           published posts
src/routes/_public/posts/$postId.tsx      "/posts/:postId"   one post
src/routes/_protected/my-posts.tsx        guard: post:create
src/routes/_protected/my-posts/index.tsx  "/my-posts"        the author's posts
src/routes/_protected/my-posts/new.tsx    "/my-posts/new"
src/routes/_protected/my-posts/$postId.tsx
```

## A route preloads; its components read

A route declares itself, reads its params and mounts Smart components. Its
loader fills the cache with the `<feature>Queries` entries those components
read: an awaited `queryClient.query({ ...entry, staleTime: "static" })` for
what the page cannot render without (a missing post must be the 404 before
anything renders), `void queryClient.query(entry).catch(() => undefined)` for what can arrive
later (the old `prefetchQuery`: no `await`, no `staleTime: "static"`, its
error swallowed and shown by the component), whose component sits in a `<QueryBoundary>`. The component
reads the data itself with `useSuspenseQuery`, never from the route.

Why: the server renders the page with its data, and the component stays
up to date when a mutation invalidates it (`docs/conventions/queries.md`).

```tsx
export const Route = createFileRoute("/_protected/my-posts/$postId")({
  loader: ({ context, params }) =>
    context.queryClient.query({
      ...postQueries.getMine(params.postId),
      staleTime: "static",
    }),
  component: EditPost,
});

function EditPost() {
  const { postId } = Route.useParams();
  return <PostEditor postId={postId} />;
}
```

## A page whose meta depends on its data reads it from `loaderData`

The loader returns what `head()` needs, and nothing else; `head()` builds the
title, the description and the Open Graph tags from it. They replace the
root's tags of the same name.

Why: `head()` runs before the components and cannot read the query cache;
`loaderData` is ready, on the server too.

```tsx
loader: async ({ context, params }) => {
  const post = await context.queryClient.query({ ...postQueries.get(params.postId), staleTime: "static" });
  return { title: post.title, description: excerpt(post.body) };
},
head: ({ loaderData }) =>
  loaderData
    ? {
        meta: [
          { title: pageTitle(loaderData.title) },
          { name: "description", content: loaderData.description },
          { property: "og:type", content: "article" },
          { property: "og:title", content: loaderData.title },
          { property: "og:description", content: loaderData.description },
        ],
      }
    : {},
```
