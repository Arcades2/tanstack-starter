import { expect, type Page } from "@playwright/test";

export async function searchUser(page: Page, email: string) {
  await page.getByRole("searchbox", { name: "Search by email" }).fill(email);
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.getByRole("row")).toHaveCount(2);
  await expect(page.getByRole("cell", { name: email })).toBeVisible();
}
