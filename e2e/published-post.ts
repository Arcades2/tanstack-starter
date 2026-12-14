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
