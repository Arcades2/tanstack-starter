import { expect, type Page } from "@playwright/test";
import { createAccount, signInAs, useOwnClientAddress } from "./accounts";
import { test } from "./fixtures";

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

// The path of the post a link leads to.
async function postUrlOf(link: ReturnType<Page["getByRole"]>) {
  const href = await link.getAttribute("href");
  if (!href) {
    throw new Error("The link has no href.");
  }
  return href;
}
