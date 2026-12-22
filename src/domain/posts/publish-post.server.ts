import { and, eq, sql } from "drizzle-orm";
import { orNotFound } from "@/lib/or-not-found";
import type { Tx } from "@/platform/db/database.server";
import { post } from "@/platform/db/schema/posts";
import type { PostTarget } from "./schemas";

export async function publishPost(
  tx: Tx,
  authorId: string,
  { postId }: PostTarget,
) {
  const [published] = await tx
    .update(post)
    .set({ publishedAt: sql`coalesce(${post.publishedAt}, now())` })
    .where(and(eq(post.id, postId), eq(post.authorId, authorId)))
    .returning();
  return orNotFound(published);
}
