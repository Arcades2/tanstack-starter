import { hashPassword } from "better-auth/crypto";
import type { Tx } from "@/platform/db/database.server";
import { account } from "@/platform/db/schema/auth";

export async function createPasswordAccount(
  tx: Tx,
  userId: string,
  password: string,
) {
  const [created] = await tx
    .insert(account)
    .values({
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
