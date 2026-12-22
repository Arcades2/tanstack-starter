import { eq, sql } from "drizzle-orm";
import { describe, expect } from "vitest";
import type { Tx } from "@/platform/db/database.server";
import { user } from "@/platform/db/schema/auth";
import { createTransactionRunner } from "@/platform/db/transaction.server";
import { captureLog } from "@/test/capture-log";
import { test } from "@/test/database";
import { createUser } from "@/test/user-factory";

function setup(tx: Tx) {
  const tasks: Array<Promise<unknown>> = [];
  const purges: Array<"purge"> = [];
  const { log, lines } = captureLog();
  const runInTransaction = createTransactionRunner((fn) => tx.transaction(fn), {
    background: (task) => tasks.push(task),
    purgeCdnCache: () => purges.push("purge"),
    log,
  });
  return {
    runInTransaction,
    lines,
    purges,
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

  test("purges the CDN cache once the writes are committed", async ({ tx }) => {
    const { runInTransaction, purges } = setup(tx);

    const purgesWhileOpen = await runInTransaction(async (inner) => {
      await createUser(inner);
      return purges.length;
    });

    expect(purgesWhileOpen).toBe(0);
    expect(purges).toEqual(["purge"]);
  });

  test("purges nothing after a rollback", async ({ tx }) => {
    const { runInTransaction, purges } = setup(tx);

    await expect(
      runInTransaction(() => Promise.reject(new Error("boom"))),
    ).rejects.toThrow("boom");

    expect(purges).toEqual([]);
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
