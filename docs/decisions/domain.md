# Domain decisions

Why the code does what its names cannot say, by file.

- `src/platform/db/schema/posts.ts`: a post is a draft until `publishedAt`
  is set; only its author sees a draft. Deleting the author deletes their
  posts.
- `src/domain/posts/schemas.ts`: `readPostSchema` takes any string: an id
  from a URL that is no UUID is a missing post (the reader returns `null`),
  not an invalid input.
- `src/domain/posts/operations/publish-post.server.ts`: a published post keeps its first
  publication date when published again.
- `src/platform/db/schema/posts.ts`: a post takes comments until `closedAt` is
  set. `lastCommentedAt` dates the last comment written: deleting that comment
  leaves it.
- `src/domain/posts/operations/mark-post-commented.server.ts`: it keeps
  `updatedAt`, which dates the author's edits, and never moves `lastCommentedAt` back: a
  transaction that started first may commit last.
- `src/domain/comments/operations/add-comment.server.ts`: an author commenting their own
  post gets no email. The email's data comes from `getPostForEmail`, which no
  server function returns: it holds the author's address.
- `src/domain/comments/operations/write-comment.server.ts`: `markPostCommented` runs
  first: it locks the post until the commit, so the post cannot close between
  the check on `closedAt` and the insert.
- `src/domain/comments/operations/refuse-spam.server.ts`: a spam check that fails lets the
  comment through: losing a real comment is worse than showing a spam.
- `src/domain/posts/operations/close-post.server.ts`: any holder of `post:close`
  closes any published post, their own or not. `writeComment` refuses a post
  already closed, so it runs before the update that closes it. The closing comment
  skips the spam check and sends no email.
- `src/domain/posts/operations/close-post.server.ts`: closing keeps `updatedAt`, as
  `markPostCommented` does.
