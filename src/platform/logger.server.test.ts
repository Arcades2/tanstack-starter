import { describe, expect, test } from "vitest";
import { captureLog } from "@/test/capture-log";
import {
  runWithRequestContext,
  setRequestUser,
} from "./request-context.server";

describe("log", () => {
  test("writes one JSON line with the event, its fields and the level name", () => {
    const { log, lines } = captureLog();

    log.info("comments.comment_added", { postId: "p1", commentId: "c1" });

    expect(lines).toEqual([
      expect.objectContaining({
        level: "info",
        event: "comments.comment_added",
        postId: "p1",
        commentId: "c1",
      }),
    ]);
  });

  test("adds the request id, then the user, of the request it runs in", () => {
    const { log, lines } = captureLog();

    runWithRequestContext({ requestId: "r1" }, () => {
      log.info("http.request");
      setRequestUser({ userId: "u1", impersonatorId: "a1" });
      log.info("posts.post_published");
    });
    log.info("app.started");

    expect(lines).toEqual([
      expect.objectContaining({ requestId: "r1" }),
      expect.objectContaining({
        requestId: "r1",
        userId: "u1",
        impersonatorId: "a1",
      }),
      expect.not.objectContaining({ requestId: expect.anything() }),
    ]);
    expect(lines[0]).not.toHaveProperty("userId");
  });

  test("redacts secrets and personal data that slip into the fields", () => {
    const { log, lines } = captureLog();

    log.warn("auth.sign_in_failed", {
      email: "ada@example.com",
      user: { id: "u1", email: "ada@example.com", password: "hunter2" },
      headers: { cookie: "session=abc", authorization: "Bearer abc" },
      body: { token: "t", secret: "s" },
    });

    expect(lines[0]).toMatchObject({
      level: "warn",
      email: "[redacted]",
      user: { id: "u1", email: "[redacted]", password: "[redacted]" },
      headers: { cookie: "[redacted]", authorization: "[redacted]" },
      body: { token: "[redacted]", secret: "[redacted]" },
    });
  });

  test("logs an error with its type, message and stack", () => {
    const { log, lines } = captureLog();

    log.error("http.request_failed", new TypeError("boom"), { path: "/x" });

    expect(lines[0]).toMatchObject({
      level: "error",
      event: "http.request_failed",
      path: "/x",
      err: {
        type: "TypeError",
        message: "boom",
        stack: expect.stringContaining("TypeError: boom"),
      },
    });
  });

  test("reports an error to the error tracker, and nothing below it", () => {
    const { log, reported } = captureLog();
    const error = new Error("boom");

    log.warn("comments.spam_check_failed");
    log.error("db.after_commit_failed", error);

    expect(reported).toEqual([{ event: "db.after_commit_failed", error }]);
  });
});
