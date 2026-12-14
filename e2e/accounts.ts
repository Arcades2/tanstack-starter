import { type BrowserContext, expect, type Page } from "@playwright/test";
import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import type { Role } from "@/domain/auth/permissions";
import { createPasswordAccount } from "@/test/account-factory";
import { uniqueAddress } from "@/test/mailpit";
import { createUser } from "@/test/user-factory";
import { e2eDatabaseUrl } from "./database";

export const accountPassword = "correct horse battery";

// A user with a verified address and a password, unique to the test, written
// straight to the e2e database: a test that needs someone signed in skips
// the sign-up journey, which auth.spec.ts covers. Without a role, the user
// has the default one.
export async function createAccount(
  name = "Ada Lovelace",
  { role }: { role?: Role } = {},
) {
  const pool = new pg.Pool({ connectionString: e2eDatabaseUrl });
  try {
    return await drizzle({ client: pool }).transaction(async (tx) => {
      const user = await createUser(tx, {
        name,
        email: uniqueAddress(),
        emailVerified: true,
        role,
      });
      await createPasswordAccount(tx, user.id, accountPassword);
      return user;
    });
  } finally {
    await pool.end();
  }
}

// Fills the sign-in form of the page shown.
export async function signIn(page: Page, email: string, password: string) {
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
}

// Signs `email` in from the sign-in page and waits for the signed-in home.
export async function signInAs(page: Page, email: string) {
  await page.goto("/sign-in");
  await signIn(page, email, accountPassword);
  await expect(page).toHaveURL("/home");
}

// Netlify's client IP header, random per test: each test gets its own rate
// limit buckets.
export async function useOwnClientAddress(context: BrowserContext) {
  const byte = () => Math.floor(Math.random() * 254) + 1;
  await context.setExtraHTTPHeaders({
    "x-nf-client-connection-ip": `10.${byte()}.${byte()}.${byte()}`,
  });
}

// Opens the user menu of the sidebar. Right after signing in, the menu
// renders again once the session is read, which can swallow a first click.
export async function openUserMenu(page: Page, name: string) {
  const menu = page.getByRole("menu");
  await expect(async () => {
    if (!(await menu.isVisible())) {
      await page.getByRole("button", { name: new RegExp(name) }).click();
    }
    await expect(menu).toBeVisible({ timeout: 1000 });
  }).toPass();
}
