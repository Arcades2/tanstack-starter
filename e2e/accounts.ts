import { type BrowserContext, expect, type Page } from "@playwright/test";
import type { Role } from "@/domain/auth/permissions";
import { createPasswordAccount } from "@/test/account-factory";
import { uniqueAddress } from "@/test/mailpit";
import { createUser } from "@/test/user-factory";
import { inE2eTransaction } from "./database";

export const accountPassword = "correct horse battery";

export function createAccount(
  name = "Ada Lovelace",
  { role, banned }: { role?: Role; banned?: boolean } = {},
) {
  return inE2eTransaction(async (tx) => {
    const user = await createUser(tx, {
      name,
      email: uniqueAddress(),
      emailVerified: true,
      role,
      banned,
    });
    await createPasswordAccount(tx, user.id, accountPassword);
    return user;
  });
}

export async function signIn(page: Page, email: string, password: string) {
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
}

export async function signInAs(page: Page, email: string) {
  await page.goto("/sign-in");
  await signIn(page, email, accountPassword);
  await expect(page).toHaveURL("/home");
}

export async function useOwnClientAddress(context: BrowserContext) {
  const byte = () => Math.floor(Math.random() * 254) + 1;
  await context.setExtraHTTPHeaders({
    "x-nf-client-connection-ip": `10.${byte()}.${byte()}.${byte()}`,
  });
}

export async function openUserMenu(page: Page, name: string) {
  const menu = page.getByRole("menu");
  await expect(async () => {
    if (!(await menu.isVisible())) {
      await page.getByRole("button", { name: new RegExp(name) }).click();
    }
    await expect(menu).toBeVisible({ timeout: 1000 });
  }).toPass();
}
