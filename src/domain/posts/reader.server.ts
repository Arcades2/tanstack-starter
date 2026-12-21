import { and, desc, eq, isNotNull, or } from "drizzle-orm";
import * as v from "valibot";
import type { Db, Tx } from "@/platform/db/database.server";
import { user } from "@/platform/db/schema/auth";
import { post } from "@/platform/db/schema/posts";

export function listPublishedPosts(executor: Db | Tx) {
  return executor
    .select(postWithAuthor)
    .from(post)
    .innerJoin(user, eq(post.authorId, user.id))
    .where(isNotNull(post.publishedAt))
    .orderBy(desc(post.publishedAt));
}

const postIdSchema = v.pipe(v.string(), v.uuid());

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

export function listAuthoredPosts(executor: Db | Tx, authorId: string) {
  return executor
    .select()
    .from(post)
    .where(eq(post.authorId, authorId))
    .orderBy(desc(post.createdAt));
}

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

export async function getPostForEmail(executor: Db | Tx, id: string) {
  const [found] = await executor
    .select({
      id: post.id,
      title: post.title,
      authorId: post.authorId,
      authorEmail: user.email,
    })
    .from(post)
    .innerJoin(user, eq(post.authorId, user.id))
    .where(eq(post.id, id));
  return found ?? null;
}

const postWithAuthor = {
  id: post.id,
  authorId: post.authorId,
  authorName: user.name,
  title: post.title,
  body: post.body,
  createdAt: post.createdAt,
  updatedAt: post.updatedAt,
  publishedAt: post.publishedAt,
  closedAt: post.closedAt,
};
