import { expect } from "@playwright/test";
import { eq } from "drizzle-orm";
import { session } from "@/platform/db/schema/auth";
import {
  accountPassword,
  createAccount,
  signIn,
  signInAs,
  useOwnClientAddress,
} from "./accounts";
import { inE2eTransaction } from "./database";
import { test } from "./fixtures";

test.beforeEach(({ context }) => useOwnClientAddress(context));

test("a user changes their name, and the sidebar shows it", async ({
  page,
}) => {
  const user = await createAccount("Ada Lovelace");
  await signInAs(page, user.email);
  await page.goto("/profile");

  const name = page.getByLabel("Name");
  await name.fill(" ");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Enter your name.")).toBeVisible();

  await name.fill("Ada King");
  await page.getByRole("button", { name: "Save" }).click();

  await expect(page.getByText("Your name is saved.")).toBeVisible();
  await expect(page.getByRole("button", { name: /Ada King/ })).toBeVisible();
});

test("a user changes their password, then signs in with it", async ({
  page,
}) => {
  const user = await createAccount("Ada Lovelace");
  const newPassword = "a brand new passphrase";
  await signInAs(page, user.email);
  await page.goto("/profile");
  const current = page.getByLabel("Current password");
  const next = page.getByLabel("New password");
  const submit = page.getByRole("button", { name: "Change password" });

  await current.fill(accountPassword);
  await next.fill("short");
  await submit.click();
  await expect(page.getByText("Use at least 8 characters.")).toBeVisible();

  await current.fill("not my password");
  await next.fill(newPassword);
  await submit.click();
  await expect(page.getByText("Your current password is wrong.")).toBeVisible();

  await current.fill(accountPassword);
  await submit.click();
  await expect(page.getByText("Your password is changed.")).toBeVisible();
  await expect(current).toHaveValue("");

  await page.getByRole("button", { name: /Ada Lovelace/ }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(page).toHaveURL("/");

  await page.goto("/sign-in");
  await signIn(page, user.email, accountPassword);
  await expect(page.getByText("Wrong email or password.")).toBeVisible();
  await signIn(page, user.email, newPassword);
  await expect(page).toHaveURL("/home");
});

test("a user signs out everywhere, this device included", async ({ page }) => {
  const user = await createAccount();
  await signInAs(page, user.email);
  await page.goto("/profile");

  await page.getByRole("button", { name: "Sign out everywhere" }).click();

  await expect(page).toHaveURL("/sign-in");
  await page.goto("/home");
  await expect(page).toHaveURL("/sign-in?redirect=%2Fhome");
});

test("a user whose session has ended signs in again, then comes back", async ({
  page,
}) => {
  const user = await createAccount();
  await signInAs(page, user.email);
  await page.goto("/profile");
  await inE2eTransaction((tx) =>
    tx.delete(session).where(eq(session.userId, user.id)),
  );
  await page.context().clearCookies({ name: /session_data/ });

  await page.getByLabel("Name").fill("Ada King");
  await page.getByRole("button", { name: "Save" }).click();

  await expect(page).toHaveURL("/sign-in?redirect=%2Fprofile");
  await signIn(page, user.email, accountPassword);
  await expect(page).toHaveURL("/profile");
});
