import { and, eq } from "drizzle-orm";
import { getReadablePost } from "@/domain/posts/reader.server";
import { AppError } from "@/lib/app-error";
import type { Tx } from "@/platform/db/database.server";
import { comment } from "@/platform/db/schema/comments";
import { log } from "@/platform/logger.server";
import { isSpam } from "@/platform/spam-check.server";
import type { AddComment, CommentTarget } from "./schemas";

export async function refuseSpam({ postId, body }: AddComment) {
  const spam = await isSpam(body).catch(() => {
    log.warn("comments.spam_check_failed", { postId });
    return false;
  });
  if (spam) {
    throw new AppError("comments_error_spam");
  }
}

export async function writeComment(
  tx: Tx,
  authorId: string,
  { postId, body }: AddComment,
) {
  const post = await getReadablePost(tx, postId, null);
  if (post === null) {
    throw new AppError("NOT_FOUND");
  }
  if (post.closedAt !== null) {
    throw new AppError("posts_error_closed");
  }
  const [written] = await tx
    .insert(comment)
    .values({ postId, authorId, body })
    .returning();
  if (!written) {
    throw new Error("The comment insert returned no row.");
  }
  return written;
}

export async function deleteOwnComment(
  tx: Tx,
  authorId: string,
  { commentId }: CommentTarget,
) {
  const [deleted] = await tx
    .delete(comment)
    .where(and(eq(comment.id, commentId), eq(comment.authorId, authorId)))
    .returning({ id: comment.id });
  return orNotFound(deleted);
}

export async function deleteAnyComment(tx: Tx, { commentId }: CommentTarget) {
  const [deleted] = await tx
    .delete(comment)
    .where(eq(comment.id, commentId))
    .returning({ id: comment.id });
  return orNotFound(deleted);
}

function orNotFound<T>(row: T | undefined): T {
  if (row === undefined) {
    throw new AppError("NOT_FOUND");
  }
  return row;
}
