import { and, desc, eq, isNotNull, or } from "drizzle-orm";
import * as v from "valibot";
import type { Db, Tx } from "@/platform/db/database.server";
import { user } from "@/platform/db/schema/auth";
import { post } from "@/platform/db/schema/posts";

// What a reader sees of a post: the post and its author's name.
const postWithAuthor = {
  id: post.id,
  authorId: post.authorId,
  authorName: user.name,
  title: post.title,
  body: post.body,
  createdAt: post.createdAt,
  updatedAt: post.updatedAt,
  publishedAt: post.publishedAt,
};

// The published posts, newest first.
export function listPublishedPosts(executor: Db | Tx) {
  return executor
    .select(postWithAuthor)
    .from(post)
    .innerJoin(user, eq(post.authorId, user.id))
    .where(isNotNull(post.publishedAt))
    .orderBy(desc(post.publishedAt));
}

// Ids come from URLs: one that is no UUID names no post, and must not reach
// Postgres, which would refuse the cast.
const postIdSchema = v.pipe(v.string(), v.uuid());

// One post, if `readerId` may read it: a published post, or a draft they
// wrote. Null otherwise: another author's draft is as absent as a missing
// post. `readerId` is null for a visitor.
export async function getReadablePost(
  executor: Db | Tx,
  id: string,
  readerId: string | null,
) {
  if (!v.is(postIdSchema, id)) {
    return null;
  }
  const readable = readerId
    ? or(isNotNull(post.publishedAt), eq(post.authorId, readerId))
    : isNotNull(post.publishedAt);
  const [found] = await executor
    .select(postWithAuthor)
    .from(post)
    .innerJoin(user, eq(post.authorId, user.id))
    .where(and(eq(post.id, id), readable));
  return found ?? null;
}

// Every post the author wrote, drafts included, newest first.
export function listAuthoredPosts(executor: Db | Tx, authorId: string) {
  return executor
    .select()
    .from(post)
    .where(eq(post.authorId, authorId))
    .orderBy(desc(post.createdAt));
}

// One post, if `authorId` wrote it; null otherwise.
export async function getAuthoredPost(
  executor: Db | Tx,
  id: string,
  authorId: string,
) {
  if (!v.is(postIdSchema, id)) {
    return null;
  }
  const [found] = await executor
    .select()
    .from(post)
    .where(and(eq(post.id, id), eq(post.authorId, authorId)));
  return found ?? null;
}
