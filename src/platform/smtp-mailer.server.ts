import { createTransport } from "nodemailer";
import type { Mailer } from "./mailer.server";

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
