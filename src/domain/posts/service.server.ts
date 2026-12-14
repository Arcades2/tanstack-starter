import { and, eq, sql } from "drizzle-orm";
import { AppError } from "@/lib/app-error";
import type { Tx } from "@/platform/db/database.server";
import { post } from "@/platform/db/schema/posts";

// Ces types la ne devraient ils pas etre dérivés des types dans le schema de la db ?
type PostContent = { title: string; body: string };
type PostTarget = { postId: string };

// Writes a new post by the author, as a draft.
// Les fonctions de service et donc d'écirtures ne valident pas les data, alors que pour moi elles devraient. La on part du principe que le schema de validation dans la server fonction assure le coup mais je ne sais pas si on doit le voir comme ça. Par exemple si on l'utilise sur un endpoint api il faudra doubler la validation. Après si on valide la, le validator de la server fonction devient redondant. A discuter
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

// Rewrites the title and the body of a post the author wrote, draft or
// published.
export async function editPost(
  tx: Tx,
  authorId: string,
  { postId, ...content }: PostTarget & PostContent,
) {
  const [edited] = await tx
    .update(post)
    .set(content)
    .where(authored(postId, authorId))
    .returning();
  return orNotFound(edited);
}

// Makes a post the author wrote readable by anyone. A published post keeps
// its first publication date.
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

// Deletes a post the author wrote.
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

// A post the author wrote: someone else's post is as missing as a deleted
// one.
function authored(postId: string, authorId: string) {
  return and(eq(post.id, postId), eq(post.authorId, authorId));
}

// The row a write touched; none means the target is gone, or never was the
// author's.
function orNotFound<T>(row: T | undefined): T {
  if (row === undefined) {
    throw new AppError("NOT_FOUND");
  }
  return row;
}
