import { describe, expect, test } from "vitest";
import { createCachePurger } from "@/platform/cdn-cache.server";
import { captureLog } from "@/test/capture-log";

function setup({ refusals }: { refusals: number }) {
  const events: Array<string> = [];
  const tasks: Array<Promise<unknown>> = [];
  const { log, lines, reported } = captureLog();
  const purge = createCachePurger({
    purgeTag: (tag) => {
      events.push(`purge ${tag}`);
      const refused = events.filter((event) => event !== "wait").length;
      return refused <= refusals
        ? Promise.reject(new Error("status code: 429"))
        : Promise.resolve();
    },
    waitBeforeRetry: () => {
      events.push("wait");
      return Promise.resolve();
    },
    background: (task) => tasks.push(task),
    log,
  });
  return {
    purge,
    events,
    lines,
    reported,
    backgroundDone: () => Promise.all(tasks),
  };
}

describe("the cache purger", () => {
  test("purges the app's tag once, in the background", async () => {
    const { purge, events, lines, backgroundDone } = setup({ refusals: 0 });

    purge();
    await backgroundDone();

    expect(events).toEqual(["purge app"]);
    expect(lines).toEqual([]);
  });

  test("tries a refused purge again after a wait", async () => {
    const { purge, events, lines, backgroundDone } = setup({ refusals: 1 });

    purge();
    await backgroundDone();

    expect(events).toEqual(["purge app", "wait", "purge app"]);
    expect(lines).toEqual([]);
  });

  test("logs an error when the second try fails too", async () => {
    const { purge, events, lines, reported, backgroundDone } = setup({
      refusals: 2,
    });

    purge();
    await backgroundDone();

    expect(events).toEqual(["purge app", "wait", "purge app"]);
    expect(lines).toMatchObject([
      {
        level: "error",
        event: "cache.purge_failed",
        err: { message: "status code: 429" },
      },
    ]);
    expect(reported).toHaveLength(1);
  });
});
