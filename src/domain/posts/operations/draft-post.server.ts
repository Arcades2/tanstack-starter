import type { PostContent } from "@/domain/posts/schemas";
import type { Tx } from "@/platform/db/database.server";
import { post } from "@/platform/db/schema/posts";

export async function draftPost(
  tx: Tx,
  authorId: string,
  content: PostContent,
) {
  const [created] = await tx
    .insert(post)
    .values({ ...content, authorId })
    .returning();
  if (!created) {
    throw new Error("The post insert returned no row.");
  }
  return created;
}
