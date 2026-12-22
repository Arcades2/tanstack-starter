import { describe, expect } from "vitest";
import { createAuth } from "@/domain/auth/instance.server";
import type { Tx } from "@/platform/db/database.server";
import { test } from "@/test/database";
import { createUser } from "@/test/user-factory";

async function setup(tx: Tx) {
  const purges: Array<"purge"> = [];
  const auth = createAuth({
    db: tx,
    purgeCdnCache: () => purges.push("purge"),
  });
  const { internalAdapter } = await auth.$context;
  return { internalAdapter, purges };
}

describe("a write of better-auth", () => {
  test("purges the CDN cache after a user update", async ({ tx }) => {
    const { internalAdapter, purges } = await setup(tx);
    const user = await createUser(tx);

    await internalAdapter.updateUser(user.id, { name: "Grace Hopper" });

    expect(purges).toEqual(["purge"]);
  });

  test("purges the CDN cache after a user is deleted", async ({ tx }) => {
    const { internalAdapter, purges } = await setup(tx);
    const user = await createUser(tx);

    await internalAdapter.deleteUser(user.id);

    expect(purges).toEqual(["purge"]);
  });

  test("purges nothing when a user signs in", async ({ tx }) => {
    const { internalAdapter, purges } = await setup(tx);
    const user = await createUser(tx);

    await internalAdapter.createSession(user.id);

    expect(purges).toEqual([]);
  });
});
