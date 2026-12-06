import { sql } from "drizzle-orm";
import {
  type RunInBackground,
  runInBackground,
} from "@/platform/background.server";
import { type Log, log } from "@/platform/logger.server";
import { db } from "./client.server";
import type { Tx } from "./database.server";

// Registers an effect outside the database (an email, a cache purge) to run
// once the transaction has committed. Dropped on rollback; a failed effect
// does not undo the mutation.
export type AfterCommit = (effect: Effect) => void;
type Effect = () => void | Promise<void>;

export type RunInTransaction = <T>(
  fn: (tx: Tx, afterCommit: AfterCommit) => Promise<T>,
) => Promise<T>;

// A forgotten slow call inside a transaction fails fast instead of holding
// a connection until the 60 s function limit.
const timeout = "10s";

// Opens a transaction: db.transaction in the app, a savepoint of the test's
// transaction in tests.
type OpenTransaction = <T>(fn: (tx: Tx) => Promise<T>) => Promise<T>;

export function createTransactionRunner(
  openTransaction: OpenTransaction,
  dependencies: { background: RunInBackground; log: Log },
): RunInTransaction {
  const runEffect = async (effect: Effect) => {
    try {
      await effect();
    } catch (error) {
      dependencies.log.error("db.after_commit_failed", error);
    }
  };

  return async (fn) => {
    const effects: Array<Effect> = [];
    const result = await openTransaction(async (tx) => {
      await tx.execute(
        sql`select set_config('statement_timeout', ${timeout}, true), set_config('idle_in_transaction_session_timeout', ${timeout}, true)`,
      );
      return fn(tx, (effect) => {
        effects.push(effect);
      });
    });
    for (const effect of effects) {
      dependencies.background(runEffect(effect));
    }
    return result;
  };
}

export const runInTransaction = createTransactionRunner(
  (fn) => db.transaction(fn),
  {
    background: runInBackground,
    log,
  },
);
