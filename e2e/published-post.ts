import { eq } from "drizzle-orm";
import { post } from "@/platform/db/schema/posts";
import { createPost } from "@/test/post-factory";
import { inE2eTransaction } from "./database";

export function createPublishedPost(authorId: string) {
  return inE2eTransaction((tx) =>
    createPost(tx, {
      authorId,
      title: `Notes ${crypto.randomUUID()}`,
      publishedAt: new Date(),
    }),
  );
}

export function closePublishedPost(postId: string) {
  return inE2eTransaction((tx) =>
    tx.update(post).set({ closedAt: new Date() }).where(eq(post.id, postId)),
  );
}
