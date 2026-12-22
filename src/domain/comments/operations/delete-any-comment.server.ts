import { eq } from "drizzle-orm";
import type { CommentTarget } from "@/domain/comments/schemas";
import { orNotFound } from "@/lib/or-not-found";
import type { Tx } from "@/platform/db/database.server";
import { comment } from "@/platform/db/schema/comments";

export async function deleteAnyComment(tx: Tx, { commentId }: CommentTarget) {
  const [deleted] = await tx
    .delete(comment)
    .where(eq(comment.id, commentId))
    .returning({ id: comment.id });
  return orNotFound(deleted);
}
