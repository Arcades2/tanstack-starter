import type { Mailer } from "./mailer.server";

// Sends through Resend's HTTP API: Netlify Functions cannot open outbound
// SMTP connections. The message is already rendered; Resend's `react` prop
// is never used, so what Mailpit shows locally is what Resend sends.
export function createResendMailer({
  apiKey,
  from,
  baseUrl = "https://api.resend.com",
}: {
  apiKey: string;
  from: string;
  baseUrl?: string;
}): Mailer {
  return {
    send: async ({ to, subject, html, text }) => {
      const response = await fetch(`${baseUrl}/emails`, {
        method: "POST",
        headers: {
          authorization: `Bearer ${apiKey}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({ from, to: [to], subject, html, text }),
      });
      if (!response.ok) {
        throw new Error(
          `Resend refused the email (${response.status}): ${await errorMessage(response)}`,
        );
      }
    },
  };
}

async function errorMessage(response: Response) {
  const body: unknown = await response.json().catch(() => null);
  if (
    typeof body === "object" &&
    body !== null &&
    "message" in body &&
    typeof body.message === "string"
  ) {
    return body.message;
  }
  return response.statusText;
}
