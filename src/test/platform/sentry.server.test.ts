import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { runWithRequestContext } from "@/platform/request-context.server";
import { createErrorReporter } from "@/platform/sentry.server";

const received: Array<string> = [];
const sentry = createServer((request, response) => {
  const chunks: Array<Buffer> = [];
  request.on("data", (chunk: Buffer) => chunks.push(chunk));
  request.on("end", () => {
    const envelope = Buffer.concat(chunks).toString();
    if (envelope.includes('"type":"event"')) {
      received.push(envelope);
    }
    response.end("{}");
  });
});

beforeAll(
  () => new Promise<void>((resolve) => sentry.listen(0, "127.0.0.1", resolve)),
);
afterAll(() => {
  sentry.close();
});

function sentryDsn() {
  const { port } = sentry.address() as AddressInfo;
  return `http://key@127.0.0.1:${port}/1`;
}

describe("createErrorReporter", () => {
  test("does nothing without a DSN", async () => {
    const tasks: Array<Promise<unknown>> = [];
    const reportError = await createErrorReporter({
      dsn: undefined,
      environment: "production",
      background: (task) => tasks.push(task),
    });

    reportError("http.unexpected_error", new Error("boom"));

    expect(tasks).toEqual([]);
  });

  test("sends the error, its event, request and user in the background", async () => {
    const tasks: Array<Promise<unknown>> = [];
    const reportError = await createErrorReporter({
      dsn: sentryDsn(),
      environment: "deploy-preview",
      background: (task) => tasks.push(task),
    });

    runWithRequestContext(
      { requestId: "r1", userId: "u1", impersonatorId: "a1" },
      () =>
        reportError(
          "http.unexpected_error",
          new Error("No mailbox for ada@example.com"),
        ),
    );
    expect(received).toEqual([]);
    await Promise.all(tasks);

    expect(received).toHaveLength(1);
    const event = JSON.parse(received[0]?.split("\n")[2] ?? "");
    expect(event).toMatchObject({
      environment: "deploy-preview",
      user: { id: "u1" },
      tags: {
        event: "http.unexpected_error",
        requestId: "r1",
        impersonatorId: "a1",
      },
      exception: {
        values: [{ type: "Error", value: "No mailbox for [redacted]" }],
      },
    });
  });

  test("sends the same error again for another request", async () => {
    const tasks: Array<Promise<unknown>> = [];
    const reportError = await createErrorReporter({
      dsn: sentryDsn(),
      environment: "deploy-preview",
      background: (task) => tasks.push(task),
    });
    received.length = 0;

    for (const requestId of ["r1", "r2"]) {
      runWithRequestContext({ requestId }, () =>
        reportError("http.unexpected_error", new Error("boom")),
      );
    }
    await Promise.all(tasks);

    expect(received).toHaveLength(2);
  });
});
