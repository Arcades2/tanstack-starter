import { setTimeout } from "node:timers/promises";
import { expect, type Page } from "@playwright/test";
import {
  accountPassword,
  createAccount,
  openUserMenu,
  signIn,
  signInAs,
  useOwnClientAddress,
} from "./accounts";
import { test } from "./fixtures";
import { createPublishedPost } from "./published-post";

test.beforeEach(({ context }) => useOwnClientAddress(context));

test("an admin drafts, publishes, edits and deletes a post", async ({
  page,
  browser,
}) => {
  const admin = await createAccount("Ada Admin", { role: "admin" });
  const title = `Notes ${crypto.randomUUID()}`;
  await signInAs(page, admin.email);

  await page.getByRole("link", { name: "My posts" }).click();
  await expect(page).toHaveURL("/my-posts");
  await page.getByRole("link", { name: "New post" }).click();
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByText("Give the post a title.")).toBeVisible();
  await page.getByLabel("Title").fill(title);
  await page.getByLabel("Text").fill("First paragraph.\n\nSecond paragraph.");
  await page.getByRole("button", { name: "Save draft" }).click();

  await expect(page).toHaveURL("/my-posts");
  const row = page.getByRole("row", { name: new RegExp(title) });
  await expect(row).toContainText("Draft");
  const postUrl = await postUrlOf(row.getByRole("link", { name: "View" }));

  const visitor = await browser.newPage();
  expect((await visitor.goto(postUrl))?.status()).toBe(404);

  await row.getByRole("button", { name: "Publish" }).click();
  await expect(page.getByText(`“${title}” is published.`)).toBeVisible();
  await expect(row).toContainText("Published on");

  await visitor.goto("/posts");
  await visitor.getByRole("link", { name: title }).click();
  await expect(visitor.getByRole("heading", { name: title })).toBeVisible();
  await expect(visitor.getByText("Second paragraph.")).toBeVisible();
  await expect(visitor.locator('meta[property="og:type"]')).toHaveAttribute(
    "content",
    "article",
  );

  await row.getByRole("link", { name: "Edit" }).click();
  await page.getByLabel("Title").fill(`${title} revised`);
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("The post is saved.")).toBeVisible();
  await visitor.reload();
  await expect(
    visitor.getByRole("heading", { name: `${title} revised` }),
  ).toBeVisible();

  await page.getByRole("link", { name: "My posts" }).click();
  await row.getByRole("button", { name: "Delete" }).click();
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Delete" })
    .click();
  await expect(page.getByText(`“${title} revised” is deleted.`)).toBeVisible();
  await expect(row).toBeHidden();
  expect((await visitor.goto(postUrl))?.status()).toBe(404);
  await visitor.close();
});

test("another author's draft is the 404", async ({ page }) => {
  const author = await createAccount("Ada Admin", { role: "admin" });
  const other = await createAccount("Grace Admin", { role: "admin" });
  const title = `Draft ${crypto.randomUUID()}`;
  await signInAs(page, author.email);
  await page.getByRole("link", { name: "My posts" }).click();
  await page.getByRole("link", { name: "New post" }).click();
  await page.getByLabel("Title").fill(title);
  await page.getByLabel("Text").fill("Not ready yet.");
  await page.getByRole("button", { name: "Save draft" }).click();
  const row = page.getByRole("row", { name: new RegExp(title) });
  const postUrl = await postUrlOf(row.getByRole("link", { name: "View" }));

  await page.goto(postUrl);
  await expect(page.getByText("only you can read it")).toBeVisible();

  await page.context().clearCookies();
  await signInAs(page, other.email);
  expect((await page.goto(postUrl))?.status()).toBe(404);
  expect(
    (await page.goto(postUrl.replace("/posts/", "/my-posts/")))?.status(),
  ).toBe(404);
});

test("signing out forgets the user's posts, for whoever signs in next", async ({
  page,
}) => {
  const first = await createAccount("Ada Admin", { role: "admin" });
  const next = await createAccount("Grace Admin", { role: "admin" });
  const post = await createPublishedPost(first.id);
  await signInAs(page, first.email);
  await page.getByRole("link", { name: "My posts" }).click();
  await expect(page.getByText(post.title)).toBeVisible();

  await openUserMenu(page, "Ada Admin");
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await page.getByRole("link", { name: "Sign in" }).click();
  await expect(page).toHaveURL("/sign-in");
  await page.route("**/_serverFn/**", async (route) => {
    await setTimeout(500);
    await route.continue();
  });
  await signIn(page, next.email, accountPassword);
  await expect(page).toHaveURL("/home");
  await page.getByRole("link", { name: "My posts" }).click();

  await expect(page.getByRole("heading", { name: "My posts" })).toBeVisible();
  expect(await page.getByText(post.title).count()).toBe(0);
});

test("a user has no posts to write, and is refused them with a 403", async ({
  page,
}) => {
  const user = await createAccount("Ada Lovelace");
  await signInAs(page, user.email);

  await expect(page.getByRole("link", { name: "Home" })).toBeVisible();
  await expect(page.getByRole("link", { name: "My posts" })).toBeHidden();
  expect((await page.goto("/my-posts"))?.status()).toBe(403);
  await expect(
    page.getByRole("heading", { name: "Access denied" }),
  ).toBeVisible();
});

// useSuspenseQuery never counts data under 1 s old as stale: the scripts must
// take longer than that for the default staleTime to matter.
const slowerThanSuspenseStaleTimeMs = 1500;

test("a page that hydrates late keeps the data the server read", async ({
  page,
}) => {
  const author = await createAccount("Ada Admin", { role: "admin" });
  const published = await createPublishedPost(author.id);
  const serverFnCalls: Array<string> = [];
  page.on("request", (request) => {
    if (request.url().includes("/_serverFn/")) {
      serverFnCalls.push(request.url());
    }
  });

  await page.route("**/*.js", async (route) => {
    await setTimeout(slowerThanSuspenseStaleTimeMs);
    await route.continue();
  });

  await page.goto(`/posts/${published.id}`);
  await page.waitForLoadState("networkidle");
  expect(serverFnCalls).toHaveLength(0);

  await page.getByRole("link", { name: "All posts" }).click();
  await expect(page.getByRole("link", { name: published.title })).toBeVisible();
  await page.waitForLoadState("networkidle");
  expect(serverFnCalls).toHaveLength(1);
});

async function postUrlOf(link: ReturnType<Page["getByRole"]>) {
  const href = await link.getAttribute("href");
  if (!href) {
    throw new Error("The link has no href.");
  }
  return href;
}
