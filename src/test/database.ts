import { TransactionRollbackError } from "drizzle-orm";
import { test as base } from "vitest";
import { createDatabase, type Tx } from "@/platform/db/database.server";
import { databaseUrl, workerDatabase } from "./test-databases";

export const test = base.extend<{ tx: Tx }>({
  // biome-ignore lint/correctness/noEmptyPattern: Vitest reads the fixtures this one needs from the pattern.
  tx: async ({}, use) => {
    try {
      await testDb.transaction(async (tx) => {
        await use(tx);
        tx.rollback();
      });
    } catch (error) {
      if (!(error instanceof TransactionRollbackError)) {
        throw error;
      }
    }
  },
});

// biome-ignore lint/style/noProcessEnv: Vitest's worker slot, not configuration.
const poolId = process.env.VITEST_POOL_ID ?? "1";

const testDb = createDatabase(databaseUrl(workerDatabase(poolId)), "server");
