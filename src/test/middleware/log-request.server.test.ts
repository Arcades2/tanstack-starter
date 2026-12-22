import { redirect } from "@tanstack/react-router";
import { describe, expect, test } from "vitest";
import { logRequest } from "@/middleware/log-request.server";
import { captureLog } from "@/test/capture-log";

const request = new Request("https://example.com/invoices?q=secret", {
  headers: { "x-nf-request-id": "r1" },
});

describe("logRequest", () => {
  test("logs the request without its query string", async () => {
    const { log, lines } = captureLog();
    const result = { response: new Response(null, { status: 204 }) };

    await expect(logRequest(log, request, async () => result)).resolves.toBe(
      result,
    );

    expect(lines).toMatchObject([
      {
        level: "info",
        event: "http.request",
        requestId: "r1",
        method: "GET",
        path: "/invoices",
        status: 204,
      },
    ]);
  });

  test("logs an unexpected error and throws it again", async () => {
    const { log, lines } = captureLog();
    const error = new Error("boom");

    await expect(
      logRequest(log, request, () => Promise.reject(error)),
    ).rejects.toBe(error);

    expect(lines).toMatchObject([
      { event: "http.unexpected_error", requestId: "r1" },
      { event: "http.request", status: 500 },
    ]);
  });

  test("throws a redirect again without logging an error", async () => {
    const { log, lines } = captureLog();
    const sent = redirect({ to: "/" });

    await expect(
      logRequest(log, request, () => Promise.reject(sent)),
    ).rejects.toBe(sent);

    expect(lines).toMatchObject([{ event: "http.request" }]);
  });
});
