import { expect } from "@playwright/test";
import { findEmail, uniqueAddress } from "@/test/mailpit";
import {
  accountPassword,
  createAccount,
  signIn,
  useOwnClientAddress,
} from "./accounts";
import { test } from "./fixtures";

test.beforeEach(({ context }) => useOwnClientAddress(context));

test("a visitor signs up, verifies their email, then signs out and in", async ({
  page,
}) => {
  const email = uniqueAddress();

  await page.goto("/sign-up");
  await page.getByLabel("Name").fill("Ada Lovelace");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(accountPassword);
  await page.getByRole("button", { name: "Create account" }).click();

  await expect(
    page.getByRole("heading", { name: "Check your email" }),
  ).toBeVisible();

  // Not verified yet: signing in is refused, and sends a fresh link.
  await page.goto("/sign-in");
  await signIn(page, email, accountPassword);
  await expect(page.getByText("Verify your email first")).toBeVisible();

  const verification = await findEmail(email);
  expect(verification.Subject).toBe("Verify your email address");
  const link = verification.Text.match(/https?:\/\/\S+verify-email\S+/)?.[0];
  expect(link).toBeDefined();

  await page.goto(link ?? "");

  await expect(page).toHaveURL("/home");
  await expect(page.getByText("Signed in as Ada Lovelace.")).toBeVisible();

  // A signed-in user has nothing to do on the auth pages.
  await page.goto("/sign-in");
  await expect(page).toHaveURL("/home");

  await page.getByRole("button", { name: /Ada Lovelace/ }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(page).toHaveURL("/");

  // Sent to sign in from a protected page other than the signed-in home,
  // then brought back to it, and kept there.
  await page.goto("/profile");
  await expect(page).toHaveURL("/sign-in?redirect=%2Fprofile");
  await signIn(page, email, "wrong password");
  await expect(page.getByText("Wrong email or password.")).toBeVisible();

  await signIn(page, email, accountPassword);
  await expect(page.getByRole("heading", { name: "Profile" })).toBeVisible();
  await page.waitForLoadState("networkidle");
  await expect(page).toHaveURL("/profile");
});

test("a visitor who opens a protected page is sent to sign in", async ({
  page,
}) => {
  await page.goto("/home");

  await expect(page).toHaveURL("/sign-in?redirect=%2Fhome");
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
});

test("the sign-up form shows what is wrong on each field", async ({ page }) => {
  await page.goto("/sign-up");

  await page.getByLabel("Email").fill("not an email");
  await page.getByLabel("Password").fill("short");
  await page.getByRole("button", { name: "Create account" }).click();

  await expect(page.getByText("Enter your name.")).toBeVisible();
  await expect(page.getByText("Enter a valid email address.")).toBeVisible();
  await expect(page.getByText("Use at least 8 characters.")).toBeVisible();
});

test("a user who forgot their password resets it through the email", async ({
  page,
}) => {
  const user = await createAccount();
  const newPassword = "a brand new password";

  await page.goto("/sign-in");
  await page.getByRole("link", { name: "Forgot your password?" }).click();
  await page.getByLabel("Email").fill(user.email);
  await page.getByRole("button", { name: "Send the link" }).click();
  await expect(
    page.getByText("If an account uses this address, we sent it a link"),
  ).toBeVisible();

  const reset = await findEmail(user.email);
  expect(reset.Subject).toBe("Reset your password");
  const link = reset.Text.match(/https?:\/\/\S+reset-password\/\S+/)?.[0];
  expect(link).toBeDefined();

  await page.goto(link ?? "");
  await page.getByLabel("New password").fill(newPassword);
  await page.getByRole("button", { name: "Save the password" }).click();

  await expect(page).toHaveURL("/sign-in");
  await expect(page.getByText("Your password is changed.")).toBeVisible();

  // The link is single use.
  await page.goto(link ?? "");
  await expect(
    page.getByText("This link is invalid or has expired."),
  ).toBeVisible();

  await page.goto("/sign-in");
  await signIn(page, user.email, accountPassword);
  await expect(page.getByText("Wrong email or password.")).toBeVisible();
  await signIn(page, user.email, newPassword);
  await expect(page).toHaveURL("/home");
});
