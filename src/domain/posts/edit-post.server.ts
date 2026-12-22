import { and, eq } from "drizzle-orm";
import { orNotFound } from "@/lib/or-not-found";
import type { Tx } from "@/platform/db/database.server";
import { post } from "@/platform/db/schema/posts";
import type { EditPost } from "./schemas";

export async function editPost(
  tx: Tx,
  authorId: string,
  { postId, ...content }: EditPost,
) {
  const [edited] = await tx
    .update(post)
    .set(content)
    .where(and(eq(post.id, postId), eq(post.authorId, authorId)))
    .returning();
  return orNotFound(edited);
}
