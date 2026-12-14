import { expect, type Page } from "@playwright/test";
import {
  createAccount,
  openUserMenu,
  signInAs,
  useOwnClientAddress,
} from "./accounts";
import { test } from "./fixtures";

test.beforeEach(({ context }) => useOwnClientAddress(context));

test("a user is refused the administration, with a 403", async ({ page }) => {
  const user = await createAccount("Ada Lovelace");
  await signInAs(page, user.email);

  await openUserMenu(page, "Ada Lovelace");
  await expect(page.getByRole("menuitem", { name: "Profile" })).toBeVisible();
  await expect(
    page.getByRole("menuitem", { name: "Administration" }),
  ).toBeHidden();

  const response = await page.goto("/admin");
  expect(response?.status()).toBe(403);
  await expect(
    page.getByRole("heading", { name: "Access denied" }),
  ).toBeVisible();
});

test("an admin makes a user admin", async ({ page }) => {
  const admin = await createAccount("Ada Admin", { role: "admin" });
  const user = await createAccount("Grace Hopper");
  await signInAs(page, admin.email);
  await openUserMenu(page, "Ada Admin");
  await page.getByRole("menuitem", { name: "Administration" }).click();
  await expect(page).toHaveURL("/admin");

  await searchFor(page, admin.email);
  await expect(
    page.getByRole("combobox", { name: "Role of Ada Admin" }),
  ).toBeDisabled();

  await searchFor(page, user.email);
  const role = page.getByRole("combobox", { name: "Role of Grace Hopper" });
  await expect(role).toContainText("User");
  await role.click();
  await page.getByRole("option", { name: "Admin" }).click();
  await expect(
    page.getByText("The role of Grace Hopper is changed."),
  ).toBeVisible();
  await expect(role).toContainText("Admin");

  await page.context().clearCookies();
  await signInAs(page, user.email);
  const response = await page.goto("/admin");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { name: "Users" })).toBeVisible();
});

// Narrows the list to the one user with that email.
async function searchFor(page: Page, email: string) {
  await page.getByRole("searchbox", { name: "Search by email" }).fill(email);
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.getByRole("row")).toHaveCount(2);
}
