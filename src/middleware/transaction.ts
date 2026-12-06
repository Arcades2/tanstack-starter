import { isRedirect } from "@tanstack/react-router";
import { createMiddleware } from "@tanstack/react-start";
import type { Tx } from "@/platform/db/database.server";
import {
  type AfterCommit,
  type RunInTransaction,
  runInTransaction,
} from "@/platform/db/transaction.server";

// Runs a mutation in one transaction and puts `tx` and `afterCommit` in the
// context. List it on each server function or server route method that
// writes; never globally.
export const transactionMiddleware = createMiddleware().server(({ next }) =>
  runHandlerInTransaction(runInTransaction, (tx, afterCommit) =>
    next({ context: { tx, afterCommit } }),
  ),
);

// Commits when the handler succeeds or throws a redirect, and rolls back on
// any other error and on a server route response that is neither ok nor a
// redirect. Server functions have no response at this point.
export async function runHandlerInTransaction<
  T extends { response?: Response },
>(
  run: RunInTransaction,
  handler: (tx: Tx, afterCommit: AfterCommit) => T | Promise<T>,
): Promise<T> {
  try {
    const settled = await run(async (tx, afterCommit) => {
      try {
        const result = await handler(tx, afterCommit);
        if (isRejected(result.response)) {
          throw new RejectedResponse(result);
        }
        return { result };
      } catch (error) {
        if (isRedirect(error)) {
          return { redirect: error };
        }
        throw error;
      }
    });
    if ("redirect" in settled) {
      throw settled.redirect;
    }
    return settled.result;
  } catch (error) {
    if (error instanceof RejectedResponse) {
      return error.result as T;
    }
    throw error;
  }
}

function isRejected(response: Response | undefined) {
  return response !== undefined && !response.ok && !isRedirect(response);
}

// Carries a rejected response out of the transaction, to roll it back.
class RejectedResponse extends Error {
  constructor(readonly result: unknown) {
    super("The handler returned a response that is not ok.");
  }
}
