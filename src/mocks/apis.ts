import { type AnyHandler, delay, HttpResponse, http } from "msw";
import { spamCheckUrl } from "@/platform/spam-check.server";

export type MockedApi = {
  enabled: boolean;
  handlers: Array<AnyHandler>;
};

export const mockedApis = {
  spamCheck: {
    enabled: true,
    handlers: [
      http.post<never, { text: string }>(spamCheckUrl, async ({ request }) => {
        const { text } = await request.json();
        await delay(spamCheckLatencyMs);
        return HttpResponse.json({ spam: /casino/i.test(text) });
      }),
    ],
  },
} satisfies Record<string, MockedApi>;

const spamCheckLatencyMs = 800;
