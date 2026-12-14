import { notFound } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { validate } from "@/lib/validate";
import {
  authMiddleware,
  optionalAuthMiddleware,
  requirePermission,
} from "@/middleware/auth";
import { transactionMiddleware } from "@/middleware/transaction";
import { db } from "@/platform/db/client.server";
import {
  getAuthoredPost,
  getReadablePost,
  listAuthoredPosts,
  listPublishedPosts,
} from "./reader.server";
import {
  editPostSchema,
  postContentSchema,
  postTargetSchema,
  readPostSchema,
} from "./schemas";
import { deletePost, draftPost, editPost, publishPost } from "./service.server";

// Public: anyone reads the published posts.
export const listPublishedPostsFn = createServerFn().handler(() =>
  listPublishedPosts(db),
);

// The reader may be a visitor; an author also reads their own drafts. A
// post they may not read is missing: the 404.
export const getPostFn = createServerFn()
  .middleware([optionalAuthMiddleware])
  .validator(validate(readPostSchema))
  .handler(async ({ context: { session }, data: { postId } }) => {
    const post = await getReadablePost(db, postId, session?.user.id ?? null);
    if (post === null) {
      throw notFound();
    }
    return post;
  });

// A post as its page shows it, with its author's name.
export type ReadablePost = Awaited<ReturnType<typeof getPostFn>>;

// The signed-in author's own posts, drafts included.
export const listMyPostsFn = createServerFn()
  .middleware([authMiddleware, requirePermission({ post: ["create"] })])
  .handler(({ context: { session } }) =>
    listAuthoredPosts(db, session.user.id),
  );

// One of the author's posts, as their list shows it.
export type AuthoredPost = Awaited<ReturnType<typeof listMyPostsFn>>[number];

// One of the signed-in author's posts, draft or published, to edit; another
// author's post is missing: the 404.
export const getMyPostFn = createServerFn()
  .middleware([authMiddleware, requirePermission({ post: ["create"] })])
  .validator(validate(readPostSchema))
  .handler(async ({ context: { session }, data: { postId } }) => {
    const post = await getAuthoredPost(db, postId, session.user.id);
    if (post === null) {
      throw notFound();
    }
    return post;
  });

// The writes: each one on a post of the signed-in author, behind its
// permission, in one transaction.
export const draftPostFn = createServerFn({ method: "POST" })
  .middleware([
    authMiddleware,
    requirePermission({ post: ["create"] }),
    transactionMiddleware,
  ])
  .validator(validate(postContentSchema))
  .handler(({ context: { tx, session }, data }) =>
    draftPost(tx, session.user.id, data),
  );

export const editPostFn = createServerFn({ method: "POST" })
  .middleware([
    authMiddleware,
    requirePermission({ post: ["update"] }),
    transactionMiddleware,
  ])
  .validator(validate(editPostSchema))
  .handler(({ context: { tx, session }, data }) =>
    editPost(tx, session.user.id, data),
  );

export const publishPostFn = createServerFn({ method: "POST" })
  .middleware([
    authMiddleware,
    requirePermission({ post: ["publish"] }),
    transactionMiddleware,
  ])
  .validator(validate(postTargetSchema))
  .handler(({ context: { tx, session }, data }) =>
    publishPost(tx, session.user.id, data),
  );

export const deletePostFn = createServerFn({ method: "POST" })
  .middleware([
    authMiddleware,
    requirePermission({ post: ["delete"] }),
    transactionMiddleware,
  ])
  .validator(validate(postTargetSchema))
  .handler(({ context: { tx, session }, data }) =>
    deletePost(tx, session.user.id, data),
  );
