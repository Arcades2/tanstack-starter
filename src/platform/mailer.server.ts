import { siteConfig } from "@/lib/site-config";
import { env } from "./env.server";
import { type Log, log } from "./logger.server";
import { createResendMailer } from "./resend-mailer.server";
import { createSmtpMailer } from "./smtp-mailer.server";

// One message, already rendered: the adapters send exactly these bytes, so
// Mailpit shows what production sends.
export type EmailMessage = {
  to: string;
  subject: string;
  html: string;
  text: string;
};

export type Mailer = {
  send: (message: EmailMessage) => Promise<void>;
};

// A rendered template (RenderedEmail of `@/emails/render-email`, which
// emails/ cannot import from here) addressed to someone. `template` and
// `userId` are what the log keeps; the address never is.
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

// Resend on Netlify, SMTP to Mailpit locally. With neither configured, the
// app still starts and every send fails, logged as emails.send_failed.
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

// Sends a rendered template and logs the outcome. Never rejects: a failed
// send is reported by its emails.send_failed line only. Run it through
// afterCommit or runInBackground to keep it out of the response.
export const sendEmail: SendEmail = createSendEmail({
  mailer: mailerFromEnv(),
  log,
});
