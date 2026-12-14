import { expect, type Page, test } from "@playwright/test";
import { findEmail, uniqueAddress } from "@/test/mailpit";

// Netlify's client IP header: each test gets its own rate limit buckets.
test.beforeEach(async ({ context }) => {
  const byte = () => Math.floor(Math.random() * 254) + 1;
  await context.setExtraHTTPHeaders({
    "x-nf-client-connection-ip": `10.${byte()}.${byte()}.${byte()}`,
  });
});

const accountPassword = "correct horse battery";

async function signIn(page: Page, email: string, password: string) {
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
}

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

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL("/");

  // Sent to sign in from a protected page, then brought back to it.
  await page.goto("/home");
  await expect(page).toHaveURL("/sign-in?redirect=%2Fhome");
  await signIn(page, email, "wrong password");
  await expect(page.getByText("Wrong email or password.")).toBeVisible();

  await signIn(page, email, accountPassword);
  await expect(page).toHaveURL("/home");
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
