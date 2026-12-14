import { isRedirect } from "@tanstack/react-router";
import { createMiddleware } from "@tanstack/react-start";
import type { Tx } from "@/platform/db/database.server";
import {
  type AfterCommit,
  type RunInTransaction,
  runInTransaction,
} from "@/platform/db/transaction.server";

export const transactionMiddleware = createMiddleware().server(({ next }) =>
  runHandlerInTransaction(runInTransaction, (tx, afterCommit) =>
    next({ context: { tx, afterCommit } }),
  ),
);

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

class RejectedResponse extends Error {
  constructor(readonly result: unknown) {
    super("The handler returned a response that is not ok.");
  }
}
