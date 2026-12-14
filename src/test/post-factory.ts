import type { Tx } from "@/platform/db/database.server";
import { post } from "@/platform/db/schema/posts";
import { createUser } from "./user-factory";

// Inserts a valid post and returns it: a draft by a new author, unless the
// overrides give an author or a publication date.
export async function createPost(tx: Tx, overrides: Partial<NewPost> = {}) {
  const authorId = overrides.authorId ?? (await createUser(tx)).id;
  const [created] = await tx
    .insert(post)
    .values({
      title: "On the Analytical Engine",
      body: "It weaves algebraic patterns as the loom weaves flowers.",
      ...overrides,
      authorId,
    })
    .returning();
  if (!created) {
    throw new Error("The post insert returned no row.");
  }
  return created;
}

type NewPost = typeof post.$inferInsert;
