import { describe, expect, test } from "vitest";
import { createSendEmail } from "@/platform/mailer.server";
import { captureLog } from "@/test/capture-log";
import { createFakeMailer } from "@/test/fake-mailer";

const email = {
  template: "auth-verify-email",
  to: "ada@example.com",
  userId: "u1",
  subject: "Verify your email",
  html: "<p>Verify</p>",
  text: "Verify",
};

describe("sendEmail", () => {
  test("hands the message to the mailer and logs the template and user, never the address", async () => {
    const { mailer, sent } = createFakeMailer();
    const { log, lines } = captureLog();

    await createSendEmail({ mailer, log })(email);

    expect(sent).toEqual([
      {
        to: "ada@example.com",
        subject: "Verify your email",
        html: "<p>Verify</p>",
        text: "Verify",
      },
    ]);
    expect(lines).toEqual([
      expect.objectContaining({
        level: "info",
        event: "emails.sent",
        template: "auth-verify-email",
        userId: "u1",
      }),
    ]);
    expect(JSON.stringify(lines)).not.toContain("ada@example.com");
  });

  test("logs a failed send with its error and resolves: the log is the only report", async () => {
    const failure = new Error("connection refused");
    const { mailer } = createFakeMailer({ failWith: failure });
    const { log, lines } = captureLog();

    await expect(
      createSendEmail({ mailer, log })(email),
    ).resolves.toBeUndefined();

    expect(lines).toEqual([
      expect.objectContaining({
        level: "error",
        event: "emails.send_failed",
        template: "auth-verify-email",
        userId: "u1",
        err: expect.objectContaining({ message: "connection refused" }),
      }),
    ]);
  });
});
