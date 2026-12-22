import { expect, test } from "vitest";
import { optInOnSuccess } from "@/middleware/opt-in-on-success.server";

test("a read opts in once it has succeeded", async () => {
  const events: Array<string> = [];

  const result = await optInOnSuccess(
    () => {
      events.push("read");
      return Promise.resolve("rows");
    },
    () => events.push("opt in"),
  );

  expect(result).toBe("rows");
  expect(events).toEqual(["read", "opt in"]);
});

test("a read that fails never opts in", async () => {
  const events: Array<string> = [];

  await expect(
    optInOnSuccess(
      () => Promise.reject(new Error("database down")),
      () => events.push("opt in"),
    ),
  ).rejects.toThrow("database down");

  expect(events).toEqual([]);
});
