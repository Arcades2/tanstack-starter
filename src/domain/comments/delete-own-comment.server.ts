import { and, eq } from "drizzle-orm";
import { orNotFound } from "@/lib/or-not-found";
import type { Tx } from "@/platform/db/database.server";
import { comment } from "@/platform/db/schema/comments";
import type { CommentTarget } from "./schemas";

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
