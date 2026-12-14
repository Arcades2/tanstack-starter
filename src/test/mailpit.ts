import { bypass } from "msw";

export type MailpitMessage = {
  Subject: string;
  From: { Name: string; Address: string };
  To: Array<{ Name: string; Address: string }>;
  HTML: string;
  Text: string;
};

// A unique address, so parallel tests each read only their own emails.
export function uniqueAddress() {
  return `user-${crypto.randomUUID()}@example.test`;
}

// The last email Mailpit received for `to`, waiting for it to arrive.
export function findEmail(to: string): Promise<MailpitMessage> {
  const deadline = Date.now() + timeoutMs;
  const poll = async (): Promise<MailpitMessage> => {
    const query = new URLSearchParams({ query: `to:"${to}"`, limit: "1" });
    const search = await getJson<{ messages: Array<{ ID: string }> }>(
      `/api/v1/search?${query}`,
    );
    const [found] = search.messages;
    if (found) {
      return getJson<MailpitMessage>(`/api/v1/message/${found.ID}`);
    }
    if (Date.now() > deadline) {
      throw new Error(`No email reached Mailpit for ${to} in ${timeoutMs} ms`);
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
    return poll();
  };
  return poll();
}

async function getJson<T>(path: string): Promise<T> {
  // bypass: Mailpit is test infrastructure, never an API a test mocks.
  const response = await fetch(bypass(`${mailpitUrl}${path}`));
  if (!response.ok) {
    throw new Error(`Mailpit answered ${response.status} to ${path}`);
  }
  return response.json() as Promise<T>;
}

// biome-ignore lint/style/noProcessEnv: where the compose runs Mailpit, read by tests only.
const mailpitUrl = process.env.MAILPIT_URL ?? "http://mailpit:8025";

const timeoutMs = 5000;
