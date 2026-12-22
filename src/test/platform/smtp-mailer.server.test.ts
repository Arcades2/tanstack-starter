import { describe, expect, test } from "vitest";
import { createSmtpMailer } from "@/platform/smtp-mailer.server";
import { findEmail, uniqueAddress } from "@/test/mailpit";

// biome-ignore lint/style/noProcessEnv: the compose's Mailpit, set on the app service.
const smtpUrl = process.env.SMTP_URL ?? "smtp://mailpit:1025";

describe("SmtpMailer", () => {
  test("delivers the rendered message to Mailpit, as is", async () => {
    const to = uniqueAddress();
    const mailer = createSmtpMailer({
      url: smtpUrl,
      from: "App <noreply@example.test>",
    });

    await mailer.send({
      to,
      subject: "Verify your email",
      html: "<p>Click <a href='https://example.test/verify'>here</a></p>",
      text: "Click here: https://example.test/verify",
    });

    const email = await findEmail(to);
    expect(email).toMatchObject({
      Subject: "Verify your email",
      From: { Name: "App", Address: "noreply@example.test" },
      To: [{ Address: to }],
      Text: "Click here: https://example.test/verify",
    });
    expect(email.HTML).toContain(
      "<p>Click <a href='https://example.test/verify'>here</a></p>",
    );
  });
});
