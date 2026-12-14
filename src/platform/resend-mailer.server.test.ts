import { createServer, type IncomingMessage } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, test } from "vitest";
import { createResendMailer } from "./resend-mailer.server";

type Received = { method?: string; url?: string; auth?: string; body: unknown };

// A stand-in for Resend's API on a random local port: it records each request
// and answers with `status`.
async function startResend(status: number, body: unknown) {
  const received: Array<Received> = [];
  const server = createServer(async (request, response) => {
    received.push({
      method: request.method,
      url: request.url,
      auth: request.headers.authorization,
      body: JSON.parse(await readBody(request)),
    });
    response.writeHead(status, { "content-type": "application/json" });
    response.end(JSON.stringify(body));
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  servers.push(server);
  const { port } = server.address() as AddressInfo;
  return { baseUrl: `http://127.0.0.1:${port}`, received };
}

async function readBody(request: IncomingMessage) {
  const chunks: Array<Buffer> = [];
  for await (const chunk of request) {
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString();
}

const servers: Array<ReturnType<typeof createServer>> = [];
afterEach(() => {
  for (const server of servers.splice(0)) {
    server.close();
  }
});

const message = {
  to: "ada@example.com",
  subject: "Verify your email",
  html: "<p>Verify</p>",
  text: "Verify",
};

describe("ResendMailer", () => {
  test("posts the rendered message to Resend's API with the key", async () => {
    const resend = await startResend(200, { id: "e1" });
    const mailer = createResendMailer({
      apiKey: "re_123",
      from: "App <noreply@example.com>",
      baseUrl: resend.baseUrl,
    });

    await mailer.send(message);

    expect(resend.received).toEqual([
      {
        method: "POST",
        url: "/emails",
        auth: "Bearer re_123",
        body: {
          from: "App <noreply@example.com>",
          to: ["ada@example.com"],
          subject: "Verify your email",
          html: "<p>Verify</p>",
          text: "Verify",
        },
      },
    ]);
  });

  test("rejects with Resend's status and message when it refuses the email", async () => {
    const resend = await startResend(422, {
      name: "validation_error",
      message: "The from domain is not verified.",
    });
    const mailer = createResendMailer({
      apiKey: "re_123",
      from: "App <noreply@example.com>",
      baseUrl: resend.baseUrl,
    });

    await expect(mailer.send(message)).rejects.toThrow(
      "Resend refused the email (422): The from domain is not verified.",
    );
  });
});
