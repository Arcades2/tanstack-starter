import type { Tx } from "@/platform/db/database.server";
import { comment } from "@/platform/db/schema/comments";
import { createPost } from "./post-factory";
import { createUser } from "./user-factory";

export async function createComment(
  tx: Tx,
  overrides: Partial<NewComment> = {},
) {
  const postId =
    overrides.postId ?? (await createPost(tx, { publishedAt: new Date() })).id;
  const authorId = overrides.authorId ?? (await createUser(tx)).id;
  const [created] = await tx
    .insert(comment)
    .values({
      body: "Would it compose music too?",
      ...overrides,
      postId,
      authorId,
    })
    .returning();
  if (!created) {
    throw new Error("The comment insert returned no row.");
  }
  return created;
}

type NewComment = typeof comment.$inferInsert;
