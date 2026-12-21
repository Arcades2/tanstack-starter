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
- `src/platform/db/schema/posts.ts`: a post takes comments until `closedAt` is
  set. `lastCommentedAt` dates the last comment written: deleting that comment
  leaves it.
- `src/domain/posts/service.server.ts`: `markPostCommented` keeps
  `updatedAt`, which dates the author's edits, and never moves `lastCommentedAt` back: a
  transaction that started first may commit last.
- `src/domain/use-cases/add-comment.server.ts`: an author commenting their own
  post gets no email. The email's data comes from `getPostForEmail`, which no
  server function returns: it holds the author's address.
- `src/domain/comments/service.server.ts`: a spam check that fails lets the
  comment through: losing a real comment is worse than showing a spam.
- `src/domain/use-cases/close-post.server.ts`: any holder of `post:close`
  closes any published post, their own or not. `writeComment` refuses a post
  already closed, so it runs before `markPostClosed`. The closing comment
  skips the spam check and sends no email.
- `src/domain/posts/service.server.ts`: `markPostClosed` keeps `updatedAt`,
  as `markPostCommented` does.
