import { and, eq } from "drizzle-orm";
import type { PostTarget } from "@/domain/posts/schemas";
import { orNotFound } from "@/lib/or-not-found";
import type { Tx } from "@/platform/db/database.server";
import { post } from "@/platform/db/schema/posts";

export async function deletePost(
  tx: Tx,
  authorId: string,
  { postId }: PostTarget,
) {
  const [deleted] = await tx
    .delete(post)
    .where(and(eq(post.id, postId), eq(post.authorId, authorId)))
    .returning({ id: post.id });
  return orNotFound(deleted);
}
