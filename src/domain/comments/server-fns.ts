import { createServerFn } from "@tanstack/react-start";
import { validate } from "@/lib/validate";
import { authMiddleware, requirePermission } from "@/middleware/auth";
import { transactionMiddleware } from "@/middleware/transaction";
import { db } from "@/platform/db/client.server";
import { runInTransaction } from "@/platform/db/transaction.server";
import { addComment } from "./operations/add-comment.server";
import { deleteAnyComment } from "./operations/delete-any-comment.server";
import { deleteOwnComment } from "./operations/delete-own-comment.server";
import { refuseSpam } from "./operations/refuse-spam.server";
import { listComments } from "./reader.server";
import {
  addCommentSchema,
  commentTargetSchema,
  readCommentsSchema,
} from "./schemas";

export const listCommentsFn = createServerFn()
  .validator(validate(readCommentsSchema))
  .handler(({ data: { postId } }) => listComments(db, postId));

export type PostComment = Awaited<ReturnType<typeof listCommentsFn>>[number];

export const addCommentFn = createServerFn({ method: "POST" })
  .middleware([authMiddleware, requirePermission({ comment: ["create"] })])
  .validator(validate(addCommentSchema))
  .handler(async ({ context: { session }, data }) => {
    await refuseSpam(data);
    return runInTransaction((tx, afterCommit) =>
      addComment(tx, afterCommit, session.user.id, data),
    );
  });

export const deleteOwnCommentFn = createServerFn({ method: "POST" })
  .middleware([authMiddleware, transactionMiddleware])
  .validator(validate(commentTargetSchema))
  .handler(({ context: { tx, session }, data }) =>
    deleteOwnComment(tx, session.user.id, data),
  );

export const deleteAnyCommentFn = createServerFn({ method: "POST" })
  .middleware([
    authMiddleware,
    requirePermission({ comment: ["delete-any"] }),
    transactionMiddleware,
  ])
  .validator(validate(commentTargetSchema))
  .handler(({ context: { tx }, data }) => deleteAnyComment(tx, data));
