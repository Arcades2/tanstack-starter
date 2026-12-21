import { expect, type Page } from "@playwright/test";
import { eq } from "drizzle-orm";
import { session } from "@/platform/db/schema/auth";
import {
  createAccount,
  openUserMenu,
  signInAs,
  useOwnClientAddress,
} from "./accounts";
import { inE2eTransaction } from "./database";
import { test } from "./fixtures";
import { searchUser } from "./user-search";

test.beforeEach(({ context }) => useOwnClientAddress(context));

test("an admin acts as a user, then returns to the administration", async ({
  page,
}) => {
  const admin = await createAccount("Ada Admin", { role: "admin" });
  const user = await createAccount("Grace Hopper");
  await impersonate(page, admin.email, user.email);

  await expect(page.getByText("Signed in as Grace Hopper.")).toBeVisible();
  await expect(page.getByText("You are acting as Grace Hopper")).toBeVisible();
  await page.reload();
  await expect(page.getByText("You are acting as Grace Hopper")).toBeVisible();
  await openUserMenu(page, "Grace Hopper");
  await expect(
    page.getByRole("menuitem", { name: "Administration" }),
  ).toBeHidden();
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: "Stop impersonating" }).click();

  await expect(page).toHaveURL("/admin");
  await expect(page.getByRole("button", { name: /Ada Admin/ })).toBeVisible();
  await expect(page.getByText("You are acting as")).toBeHidden();
});

test("an admin acting as a user cannot take over their account", async ({
  page,
}) => {
  const admin = await createAccount("Ada Admin", { role: "admin" });
  const user = await createAccount("Grace Hopper");
  await impersonate(page, admin.email, user.email);

  await page.goto("/profile");
  await expect(page.getByLabel("Name")).toBeVisible();
  await expect(page.getByLabel("Current password")).toBeHidden();
  await expect(
    page.getByRole("button", { name: "Sign out everywhere" }),
  ).toBeHidden();

  const refusals = await Promise.all(
    [
      "/change-password",
      "/revoke-session",
      "/revoke-sessions",
      "/revoke-other-sessions",
      "/change-email",
      "/delete-user",
    ].map((path) => postToAuth(page, path)),
  );
  for (const refusal of refusals) {
    expect(refusal).toEqual({
      status: 403,
      code: "FORBIDDEN_WHILE_IMPERSONATING",
    });
  }
});

const outOfReach = [
  { who: "another admin", account: { role: "admin" } },
  { who: "a banned user", account: { banned: true } },
] as const;

for (const { who, account } of outOfReach) {
  test(`an admin cannot act as ${who}`, async ({ page }) => {
    const admin = await createAccount("Ada Admin", { role: "admin" });
    const user = await createAccount("Grace Hopper");
    const target = await createAccount("Alan Target", account);
    await signInAs(page, admin.email);
    await page.goto("/admin");
    const button = page.getByRole("button", { name: /^Impersonate/ });

    await searchUser(page, user.email);
    await expect(button).toBeVisible();
    await searchUser(page, target.email);
    await expect(button).toBeHidden();

    const { status } = await postToAuth(page, "/admin/impersonate-user", {
      userId: target.id,
    });
    expect(status).toBe(403);
  });
}

test("signing out ends the impersonation", async ({ page }) => {
  const admin = await createAccount("Ada Admin", { role: "admin" });
  const user = await createAccount("Grace Hopper");
  await impersonate(page, admin.email, user.email);

  await openUserMenu(page, "Grace Hopper");
  await page.getByRole("menuitem", { name: "Sign out" }).click();

  await expect(page).toHaveURL("/");
  await page.goto("/home");
  await expect(page).toHaveURL("/sign-in?redirect=%2Fhome");
});

test("an expired impersonation leads the admin to sign in again", async ({
  page,
}) => {
  const admin = await createAccount("Ada Admin", { role: "admin" });
  const user = await createAccount("Grace Hopper");
  await impersonate(page, admin.email, user.email);

  await inE2eTransaction((tx) =>
    tx
      .update(session)
      .set({ expiresAt: new Date(0) })
      .where(eq(session.userId, user.id)),
  );
  await page.context().clearCookies({ name: /session_data/ });
  await page.getByRole("button", { name: "Stop impersonating" }).click();

  await expect(page).toHaveURL(/\/sign-in/);
  await signInAs(page, admin.email);
  await expect(page.getByText("Signed in as Ada Admin.")).toBeVisible();
  await expect(page.getByText("You are acting as")).toBeHidden();
});

async function impersonate(page: Page, adminEmail: string, userEmail: string) {
  await signInAs(page, adminEmail);
  await page.goto("/admin");
  await searchUser(page, userEmail);
  await page.getByRole("button", { name: "Impersonate Grace Hopper" }).click();
  await expect(page).toHaveURL("/home");
  await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
}

function postToAuth(page: Page, path: string, body: object = {}) {
  return page.evaluate(
    async ([url, json]) => {
      const response = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: json,
      });
      const { code } = await response.json();
      return { status: response.status, code };
    },
    [`/api/auth${path}`, JSON.stringify(body)] as const,
  );
}
