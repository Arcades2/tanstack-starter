import { eq, sql } from "drizzle-orm";
import { describe, expect } from "vitest";
import { user } from "@/platform/db/schema/auth";
import { captureLog } from "@/test/capture-log";
import { test } from "@/test/database";
import { createUser } from "@/test/user-factory";
import type { Tx } from "./database.server";
import { createTransactionRunner } from "./transaction.server";

// The runner opens savepoints in the test's transaction, so what it commits
// is still rolled back after each test.
function setup(tx: Tx) {
  const tasks: Array<Promise<unknown>> = [];
  const { log, lines } = captureLog();
  const runInTransaction = createTransactionRunner((fn) => tx.transaction(fn), {
    background: (task) => tasks.push(task),
    log,
  });
  return {
    runInTransaction,
    lines,
    tasks,
    backgroundDone: () => Promise.all(tasks),
  };
}

function findUser(tx: Tx, id: string) {
  return tx.select().from(user).where(eq(user.id, id));
}

describe("runInTransaction", () => {
  test("commits the writes, then runs the afterCommit effects in the background", async ({
    tx,
  }) => {
    const { runInTransaction, backgroundDone } = setup(tx);
    const events: Array<string> = [];

    const created = await runInTransaction(async (inner, afterCommit) => {
      afterCommit(() => {
        events.push("effect");
      });
      const row = await createUser(inner);
      events.push("handler done");
      return row;
    });
    await backgroundDone();

    expect(await findUser(tx, created.id)).toHaveLength(1);
    expect(events).toEqual(["handler done", "effect"]);
  });

  test("rolls back the writes and drops the afterCommit effects when the handler throws", async ({
    tx,
  }) => {
    const { runInTransaction, tasks } = setup(tx);
    const effect = () => {};
    const ids: Array<string> = [];

    await expect(
      runInTransaction(async (inner, afterCommit) => {
        afterCommit(effect);
        ids.push((await createUser(inner)).id);
        throw new Error("boom");
      }),
    ).rejects.toThrow("boom");

    expect(ids).toHaveLength(1);
    expect(await findUser(tx, ids[0] ?? "")).toEqual([]);
    expect(tasks).toEqual([]);
  });

  test("logs a failed afterCommit effect as an error and keeps the commit", async ({
    tx,
  }) => {
    const { runInTransaction, backgroundDone, lines } = setup(tx);

    const created = await runInTransaction((inner, afterCommit) => {
      afterCommit(() => {
        throw new Error("smtp down");
      });
      return createUser(inner);
    });
    await backgroundDone();

    expect(await findUser(tx, created.id)).toHaveLength(1);
    expect(lines).toEqual([
      expect.objectContaining({
        level: "error",
        event: "db.after_commit_failed",
        err: expect.objectContaining({ message: "smtp down" }),
      }),
    ]);
  });

  test("bounds statements and idle time to 10 s", async ({ tx }) => {
    const { runInTransaction } = setup(tx);

    const settings = await runInTransaction((inner) =>
      inner.execute(
        sql`select current_setting('statement_timeout') as statement, current_setting('idle_in_transaction_session_timeout') as idle`,
      ),
    );

    expect(settings).toMatchObject({
      rows: [{ statement: "10s", idle: "10s" }],
    });
  });
});
