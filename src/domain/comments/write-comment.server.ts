import { markPostCommented } from "@/domain/posts/mark-post-commented.server";
import { getReadablePost } from "@/domain/posts/reader.server";
import { AppError } from "@/lib/app-error";
import type { Tx } from "@/platform/db/database.server";
import { comment } from "@/platform/db/schema/comments";
import type { AddComment } from "./schemas";

export async function writeComment(
  tx: Tx,
  authorId: string,
  { postId, body }: AddComment,
) {
  await markPostCommented(tx, postId);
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
