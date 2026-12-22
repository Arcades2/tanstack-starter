import { expect } from "@playwright/test";
import {
  createAccount,
  openUserMenu,
  signInAs,
  useOwnClientAddress,
} from "./accounts";
import { test } from "./fixtures";

test.beforeEach(({ context }) => useOwnClientAddress(context));

test("the user menu leads to the profile", async ({ page }) => {
  const user = await createAccount("Grace Hopper");
  await signInAs(page, user.email);

  await openUserMenu(page, "Grace Hopper");
  await page.getByRole("menuitem", { name: "Profile" }).click();

  await expect(page).toHaveURL("/profile");
  await expect(page.getByRole("heading", { name: "Profile" })).toBeVisible();
});

test("signing in opens the app without reloading the page", async ({
  page,
}) => {
  const user = await createAccount("Grace Hopper");
  const documentRequests: Array<string> = [];
  page.on("request", (request) => {
    if (request.isNavigationRequest()) {
      documentRequests.push(new URL(request.url()).pathname);
    }
  });
  await signInAs(page, user.email);

  await openUserMenu(page, "Grace Hopper");

  expect(documentRequests).toEqual(["/sign-in"]);
});

test("the sidebar stays collapsed across a reload", async ({ page }) => {
  const user = await createAccount();
  await signInAs(page, user.email);
  const sidebar = page.locator('[data-slot="sidebar"][data-state]');
  await expect(sidebar).toHaveAttribute("data-state", "expanded");

  await page.getByRole("button", { name: "Toggle the sidebar" }).click();
  await expect(sidebar).toHaveAttribute("data-state", "collapsed");

  await page.reload();

  await expect(sidebar).toHaveAttribute("data-state", "collapsed");
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("the sidebar is a drawer that a link closes", async ({ page }) => {
    const user = await createAccount();
    await signInAs(page, user.email);
    const drawer = page.getByRole("dialog");
    await expect(drawer).toBeHidden();

    await page.getByRole("button", { name: "Toggle the sidebar" }).click();
    await expect(drawer).toBeVisible();
    await drawer.getByRole("link", { name: "Home" }).click();

    await expect(drawer).toBeHidden();
  });
});
