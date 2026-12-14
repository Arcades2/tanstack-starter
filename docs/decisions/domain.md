# Domain decisions

Why the code does what its names cannot say, by file.

- `src/platform/db/schema/posts.ts`: a post is a draft until `publishedAt`
  is set; only its author sees a draft. Deleting the author deletes their
  posts.
- `src/domain/posts/schemas.ts`: `readPostSchema` takes any string: an id
  from a URL that is no UUID is a missing post (the reader returns `null`),
  not an invalid input.
- `src/domain/posts/service.server.ts`: a published post keeps its first
  publication date when published again.
