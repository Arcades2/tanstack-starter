import { expect, type Response } from "@playwright/test";
import { createAccount, signInAs, useOwnClientAddress } from "./accounts";
import { test } from "./fixtures";
import { createPublishedPost } from "./published-post";

test.beforeEach(({ context }) => useOwnClientAddress(context));

test("a visitor's list of posts is for the CDN to keep, its page and its JSON alone", async ({
  page,
}) => {
  const author = await createAccount("Ada Admin", { role: "admin" });
  const post = await createPublishedPost(author.id);

  expect(cdnCacheOf(await page.goto("/posts"))).toContain("s-maxage=2592000");
  expect(cdnCacheOf(await page.goto("/"))).toBeUndefined();
  expect(cdnCacheOf(await page.goto("/sign-in"))).toBeUndefined();
  expect(cdnCacheOf(await page.goto(`/posts/${post.id}`))).toBeUndefined();

  const listRead = page.waitForResponse(/\/_serverFn\//);
  await page.getByRole("link", { name: "All posts" }).click();
  const { status, headers } = await summaryOf(await listRead);
  expect(status).toBe(200);
  expect(headers["netlify-cdn-cache-control"]).toContain("s-maxage=2592000");
  expect(headers["netlify-vary"]).toContain(",query");
  expect(headers["x-cdn-cache-opt-in"]).toBeUndefined();
});

test("a signed-in user's list of posts is stored nowhere", async ({ page }) => {
  const user = await createAccount("Ada Lovelace");
  await signInAs(page, user.email);

  const response = await page.goto("/posts");

  expect(cdnCacheOf(response)).toBeUndefined();
  expect(response?.headers()["cache-control"]).toBe("no-store");
});

function cdnCacheOf(response: Response | null) {
  return response?.headers()["netlify-cdn-cache-control"];
}

async function summaryOf(response: Response) {
  return { status: response.status(), headers: await response.allHeaders() };
}
