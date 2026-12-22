import { HttpResponse, http } from "msw";
import { describe, expect, test } from "vitest";
import { isSpam, spamCheckUrl } from "@/platform/spam-check.server";
import { mockServer } from "@/test/mock-server";

describe("isSpam", () => {
  test.each([true, false])("answers the API's verdict: %s", async (spam) => {
    mockServer.use(http.post(spamCheckUrl, () => HttpResponse.json({ spam })));

    expect(await isSpam("Splendid notes.")).toBe(spam);
  });

  test("sends the text to check", async () => {
    mockServer.use(
      http.post(spamCheckUrl, async ({ request }) => {
        const { text } = (await request.json()) as { text: string };
        return HttpResponse.json({ spam: text === "Win a casino bonus" });
      }),
    );

    expect(await isSpam("Win a casino bonus")).toBe(true);
  });

  test("rejects when the API fails or answers something else", async () => {
    mockServer.use(
      http.post(spamCheckUrl, () => new HttpResponse(null, { status: 503 })),
    );
    await expect(isSpam("Splendid notes.")).rejects.toThrow("503");

    mockServer.use(
      http.post(spamCheckUrl, () => HttpResponse.json({ verdict: "ham" })),
    );
    await expect(isSpam("Splendid notes.")).rejects.toThrow();
  });
});
