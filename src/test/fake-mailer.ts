import type { EmailMessage, Mailer } from "@/platform/mailer.server";

export function createFakeMailer({ failWith }: { failWith?: Error } = {}) {
  const sent: Array<EmailMessage> = [];
  const mailer: Mailer = {
    send: (message) => {
      if (failWith) {
        return Promise.reject(failWith);
      }
      sent.push(message);
      return Promise.resolve();
    },
  };
  return { mailer, sent };
}
