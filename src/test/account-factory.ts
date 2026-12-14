import { hashPassword } from "better-auth/crypto";
import type { Tx } from "@/platform/db/database.server";
import { account } from "@/platform/db/schema/auth";

// Gives a user a password to sign in with, hashed as better-auth hashes it,
// and returns the account.
export async function createPasswordAccount(
  tx: Tx,
  userId: string,
  password: string,
) {
  const [created] = await tx
    .insert(account)
    .values({
      // better-auth's credential account: the provider is "credential" and
      // its id is the user's.
      providerId: "credential",
      accountId: userId,
      userId,
      password: await hashPassword(password),
    })
    .returning();
  if (!created) {
    throw new Error("The account insert returned no row.");
  }
  return created;
}
