import type { EmailMessage, Mailer } from "@/platform/mailer.server";

// A Mailer that keeps what it was asked to send, for integration tests.
// `failWith` makes every send reject with that error.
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
