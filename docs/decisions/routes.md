# Routes decisions

Why the code does what its names cannot say, by file.

- `src/router.tsx`: a `notFound()` renders in the layout of the nearest
  route that matched.
- `src/routes/__root.tsx`: a URL that matches no route renders no layout
  route, so the root's not-found brings the public layout.
