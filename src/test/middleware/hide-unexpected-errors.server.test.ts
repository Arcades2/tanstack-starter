import { notFound, redirect } from "@tanstack/react-router";
import { describe, expect, test } from "vitest";
import { AppError } from "@/lib/app-error";
import { hideUnexpectedErrors } from "@/middleware/hide-unexpected-errors.server";
import { runWithRequestContext } from "@/platform/request-context.server";
import { captureLog } from "@/test/capture-log";

function thrownBy(run: () => Promise<unknown>) {
  return run().then(
    () => expect.unreachable("the handler should have thrown"),
    (error: unknown) => error,
  );
}

describe("hideUnexpectedErrors", () => {
  test("returns what the handler returns", async () => {
    const { log } = captureLog();
    await expect(hideUnexpectedErrors(log, async () => "ok")).resolves.toBe(
      "ok",
    );
  });

  test("lets an AppError through and logs its code at debug", async () => {
    const { log, lines } = captureLog();
    const sent = new AppError("FORBIDDEN");
    const thrown = await thrownBy(() =>
      hideUnexpectedErrors(log, () => Promise.reject(sent)),
    );
    expect(thrown).toBe(sent);
    expect(lines).toMatchObject([
      { level: "debug", event: "http.app_error", code: "FORBIDDEN" },
    ]);
  });

  test("lets a redirect and a notFound through without logging", async () => {
    const { log, lines } = captureLog();
    const sentRedirect = redirect({ to: "/" });
    const sentNotFound = notFound();
    expect(
      await thrownBy(() =>
        hideUnexpectedErrors(log, () => Promise.reject(sentRedirect)),
      ),
    ).toBe(sentRedirect);
    expect(
      await thrownBy(() =>
        hideUnexpectedErrors(log, () => Promise.reject(sentNotFound)),
      ),
    ).toBe(sentNotFound);
    expect(lines).toEqual([]);
  });

  test("logs any other error with its stack and hides it behind INTERNAL", async () => {
    const { log, lines } = captureLog();
    const thrown = await runWithRequestContext({ requestId: "req-1" }, () =>
      thrownBy(() =>
        hideUnexpectedErrors(log, () =>
          Promise.reject(new Error("connection refused")),
        ),
      ),
    );
    expect(thrown).toBeInstanceOf(AppError);
    expect(thrown).toMatchObject({ code: "INTERNAL", requestId: "req-1" });
    expect(lines).toMatchObject([
      {
        level: "error",
        event: "http.unexpected_error",
        requestId: "req-1",
        err: {
          message: "connection refused",
          stack: expect.stringContaining("connection refused"),
        },
      },
    ]);
  });
});
