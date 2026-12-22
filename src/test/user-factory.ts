import type { Tx } from "@/platform/db/database.server";
import { user } from "@/platform/db/schema/auth";

export async function createUser(tx: Tx, overrides: Partial<NewUser> = {}) {
  const suffix = crypto.randomUUID();
  const [created] = await tx
    .insert(user)
    .values({
      name: "Ada Lovelace",
      email: `ada-${suffix}@example.com`,
      ...overrides,
    })
    .returning();
  if (!created) {
    throw new Error("The user insert returned no row.");
  }
  return created;
}

type NewUser = typeof user.$inferInsert;
