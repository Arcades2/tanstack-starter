import { notFound } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { validate } from "@/lib/validate";
import {
  authMiddleware,
  optionalAuthMiddleware,
  requirePermission,
} from "@/middleware/auth";
import { cachedRead } from "@/middleware/cached-read";
import { transactionMiddleware } from "@/middleware/transaction";
import { db } from "@/platform/db/client.server";
import { closePost } from "./operations/close-post.server";
import { deletePost } from "./operations/delete-post.server";
import { draftPost } from "./operations/draft-post.server";
import { editPost } from "./operations/edit-post.server";
import { publishPost } from "./operations/publish-post.server";
import {
  getAuthoredPost,
  getReadablePost,
  listAuthoredPosts,
  listPublishedPosts,
} from "./reader.server";
import {
  closePostSchema,
  editPostSchema,
  postContentSchema,
  postTargetSchema,
  readPostSchema,
} from "./schemas";

export const listPublishedPostsFn = createServerFn()
  .middleware([cachedRead("until-edited")])
  .handler(() => listPublishedPosts(db));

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

export type ReadablePost = Awaited<ReturnType<typeof getPostFn>>;

export const listMyPostsFn = createServerFn()
  .middleware([authMiddleware, requirePermission({ post: ["create"] })])
  .handler(({ context: { session } }) =>
    listAuthoredPosts(db, session.user.id),
  );

export type AuthoredPost = Awaited<ReturnType<typeof listMyPostsFn>>[number];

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

export const closePostFn = createServerFn({ method: "POST" })
  .middleware([
    authMiddleware,
    requirePermission({ post: ["close"] }),
    transactionMiddleware,
  ])
  .validator(validate(closePostSchema))
  .handler(({ context: { tx, afterCommit, session }, data }) =>
    closePost(tx, afterCommit, session.user.id, data),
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
