import { redirect } from "@tanstack/react-router";
import { describe, expect, test } from "vitest";
import type { Tx } from "@/platform/db/database.server";
import type { RunInTransaction } from "@/platform/db/transaction.server";
import { runHandlerInTransaction } from "./transaction";

// A runner that records whether the transaction committed or rolled back.
function fakeRunner() {
  const outcomes: Array<"commit" | "rollback"> = [];
  const run: RunInTransaction = async (fn) => {
    try {
      const result = await fn({} as Tx, () => {});
      outcomes.push("commit");
      return result;
    } catch (error) {
      outcomes.push("rollback");
      throw error;
    }
  };
  return { run, outcomes };
}

describe("runHandlerInTransaction", () => {
  test("commits when the handler succeeds", async () => {
    const { run, outcomes } = fakeRunner();

    const result = await runHandlerInTransaction(run, () => ({
      response: undefined,
      result: "ok",
    }));

    expect(result.result).toBe("ok");
    expect(outcomes).toEqual(["commit"]);
  });

  test("commits, then rethrows, when the handler throws a redirect", async () => {
    const { run, outcomes } = fakeRunner();

    const thrown = await runHandlerInTransaction(run, () => {
      throw redirect({ to: "/" });
    }).catch((error: unknown) => error);

    expect(thrown).toBeInstanceOf(Response);
    expect((thrown as Response).status).toBe(307);
    expect(outcomes).toEqual(["commit"]);
  });

  test("rolls back and rethrows when the handler throws anything else", async () => {
    const { run, outcomes } = fakeRunner();

    await expect(
      runHandlerInTransaction(run, () => {
        throw new Error("boom");
      }),
    ).rejects.toThrow("boom");
    expect(outcomes).toEqual(["rollback"]);
  });

  test("rolls back and returns a server route response that is not ok", async () => {
    const { run, outcomes } = fakeRunner();
    const response = new Response(null, { status: 422 });

    const result = await runHandlerInTransaction(run, () => ({ response }));

    expect(result.response).toBe(response);
    expect(outcomes).toEqual(["rollback"]);
  });

  test("commits a server route response that redirects", async () => {
    const { run, outcomes } = fakeRunner();

    await runHandlerInTransaction(run, () => ({
      response: redirect({ to: "/" }),
    }));

    expect(outcomes).toEqual(["commit"]);
  });
});
