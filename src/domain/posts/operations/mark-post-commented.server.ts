import { and, eq, isNotNull, sql } from "drizzle-orm";
import { orNotFound } from "@/lib/or-not-found";
import type { Tx } from "@/platform/db/database.server";
import { post } from "@/platform/db/schema/posts";

export async function markPostCommented(tx: Tx, postId: string) {
  const [commented] = await tx
    .update(post)
    .set({
      lastCommentedAt: sql`greatest(${post.lastCommentedAt}, now())`,
      updatedAt: sql`${post.updatedAt}`,
    })
    .where(and(eq(post.id, postId), isNotNull(post.publishedAt)))
    .returning({ id: post.id });
  return orNotFound(commented);
}
