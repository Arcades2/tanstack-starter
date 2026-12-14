import { createTransport } from "nodemailer";
import type { Mailer } from "./mailer.server";

// Sends over SMTP: Mailpit locally and in tests. Never in a Netlify Function,
// which cannot open outbound SMTP connections (ResendMailer there).
export function createSmtpMailer({
  url,
  from,
}: {
  url: string;
  from: string;
}): Mailer {
  const transport = createTransport(url);
  return {
    send: async ({ to, subject, html, text }) => {
      await transport.sendMail({ from, to, subject, html, text });
    },
  };
}
