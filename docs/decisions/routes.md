# Routes decisions

Why the code does what its names cannot say, by file.

- `src/router.tsx`: a `notFound()` renders in the layout of the nearest
  route that matched.
- `src/routes/__root.tsx`: a URL that matches no route renders no layout
  route, so the root's not-found brings the public layout.
- `src/router.tsx`: a mutation refused as `UNAUTHENTICATED` empties the query
  cache before leaving for the sign-in page. The session it holds has ended,
  and that page would take it for a signed-in user and send them back.
