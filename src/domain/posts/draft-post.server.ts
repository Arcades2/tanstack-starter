import type { Tx } from "@/platform/db/database.server";
import { post } from "@/platform/db/schema/posts";
import type { PostContent } from "./schemas";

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
