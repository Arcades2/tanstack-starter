import { sql } from "drizzle-orm";
import {
  type RunInBackground,
  runInBackground,
} from "@/platform/background.server";
import { type PurgeCdnCache, purgeCdnCache } from "@/platform/cdn-cache.server";
import { type Log, log } from "@/platform/logger.server";
import { db } from "./client.server";
import type { Tx } from "./database.server";

export type AfterCommit = (effect: Effect) => void;

export type RunInTransaction = <T>(
  fn: (tx: Tx, afterCommit: AfterCommit) => Promise<T>,
) => Promise<T>;

export function createTransactionRunner(
  openTransaction: OpenTransaction,
  dependencies: {
    background: RunInBackground;
    purgeCdnCache: PurgeCdnCache;
    log: Log;
  },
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
    dependencies.purgeCdnCache();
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
    purgeCdnCache,
    log,
  },
);

type Effect = () => void | Promise<void>;

type OpenTransaction = <T>(fn: (tx: Tx) => Promise<T>) => Promise<T>;

const timeout = "10s";
