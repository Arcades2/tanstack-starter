import * as v from "valibot";

export const spamCheckUrl = "https://api.spam-check.example/v1/check";

export async function isSpam(text: string): Promise<boolean> {
  const response = await fetch(spamCheckUrl, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ text }),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!response.ok) {
    throw new Error(`The spam check answered ${response.status}.`);
  }
  return v.parse(verdictSchema, await response.json()).spam;
}

const verdictSchema = v.object({ spam: v.boolean() });

const timeoutMs = 3000;
