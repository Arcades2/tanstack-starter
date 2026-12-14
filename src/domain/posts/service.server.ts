import { and, eq, isNotNull, sql } from "drizzle-orm";
import { AppError } from "@/lib/app-error";
import type { Tx } from "@/platform/db/database.server";
import { post } from "@/platform/db/schema/posts";
import type { EditPost, PostContent, PostTarget } from "./schemas";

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

export async function editPost(
  tx: Tx,
  authorId: string,
  { postId, ...content }: EditPost,
) {
  const [edited] = await tx
    .update(post)
    .set(content)
    .where(authored(postId, authorId))
    .returning();
  return orNotFound(edited);
}

export async function publishPost(
  tx: Tx,
  authorId: string,
  { postId }: PostTarget,
) {
  const [published] = await tx
    .update(post)
    .set({ publishedAt: sql`coalesce(${post.publishedAt}, now())` })
    .where(authored(postId, authorId))
    .returning();
  return orNotFound(published);
}

export async function deletePost(
  tx: Tx,
  authorId: string,
  { postId }: PostTarget,
) {
  const [deleted] = await tx
    .delete(post)
    .where(authored(postId, authorId))
    .returning({ id: post.id });
  return orNotFound(deleted);
}

export async function markPostCommented(tx: Tx, postId: string) {
  const [commented] = await tx
    .update(post)
    .set({ lastCommentedAt: sql`now()`, updatedAt: sql`${post.updatedAt}` })
    .where(and(eq(post.id, postId), isNotNull(post.publishedAt)))
    .returning({ id: post.id });
  return orNotFound(commented);
}

function authored(postId: string, authorId: string) {
  return and(eq(post.id, postId), eq(post.authorId, authorId));
}

function orNotFound<T>(row: T | undefined): T {
  if (row === undefined) {
    throw new AppError("NOT_FOUND");
  }
  return row;
}
