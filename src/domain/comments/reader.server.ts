import { asc, eq } from "drizzle-orm";
import type { Db, Tx } from "@/platform/db/database.server";
import { user } from "@/platform/db/schema/auth";
import { comment } from "@/platform/db/schema/comments";

export function listComments(executor: Db | Tx, postId: string) {
  return executor
    .select(commentWithAuthor)
    .from(comment)
    .innerJoin(user, eq(comment.authorId, user.id))
    .where(eq(comment.postId, postId))
    .orderBy(asc(comment.createdAt), asc(comment.id));
}

export async function getComment(executor: Db | Tx, id: string) {
  const [found] = await executor
    .select(commentWithAuthor)
    .from(comment)
    .innerJoin(user, eq(comment.authorId, user.id))
    .where(eq(comment.id, id));
  return found ?? null;
}

const commentWithAuthor = {
  id: comment.id,
  authorId: comment.authorId,
  authorName: user.name,
  body: comment.body,
  createdAt: comment.createdAt,
};
