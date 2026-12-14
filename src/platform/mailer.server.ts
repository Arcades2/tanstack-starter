import { siteConfig } from "@/lib/site-config";
import { env } from "./env.server";
import { type Log, log } from "./logger.server";
import { createResendMailer } from "./resend-mailer.server";
import { createSmtpMailer } from "./smtp-mailer.server";

export type EmailMessage = {
  to: string;
  subject: string;
  html: string;
  text: string;
};

export type Mailer = {
  send: (message: EmailMessage) => Promise<void>;
};

export type Email = EmailMessage & { template: string; userId?: string };

export type SendEmail = (email: Email) => Promise<void>;

export function createSendEmail(dependencies: {
  mailer: Mailer;
  log: Log;
}): SendEmail {
  return async ({ template, userId, ...message }) => {
    try {
      await dependencies.mailer.send(message);
      dependencies.log.info("emails.sent", { template, userId });
    } catch (error) {
      dependencies.log.error("emails.send_failed", error, { template, userId });
    }
  };
}

function mailerFromEnv(): Mailer {
  if (env.RESEND_API_KEY) {
    if (!env.MAIL_FROM) {
      throw new Error("MAIL_FROM is required with RESEND_API_KEY");
    }
    return createResendMailer({
      apiKey: env.RESEND_API_KEY,
      from: env.MAIL_FROM,
    });
  }
  if (env.SMTP_URL) {
    return createSmtpMailer({
      url: env.SMTP_URL,
      from: env.MAIL_FROM ?? `${siteConfig.name} <noreply@localhost>`,
    });
  }
  return {
    send: () =>
      Promise.reject(
        new Error(
          "No mailer configured: set RESEND_API_KEY and MAIL_FROM, or SMTP_URL",
        ),
      ),
  };
}

export const sendEmail: SendEmail = createSendEmail({
  mailer: mailerFromEnv(),
  log,
});
