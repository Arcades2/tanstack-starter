import { expect } from "@playwright/test";
import { test } from "./fixtures";

test.describe("a French browser", () => {
  test.use({ locale: "fr-FR" });

  test("gets the app in French on its first visit", async ({ page }) => {
    await page.goto("/");

    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
    await expect(page.getByRole("button", { name: "Thème" })).toBeVisible();
  });
});

test("the language chosen in the header survives a reload", async ({
  page,
}) => {
  await page.goto("/");

  await page.getByRole("button", { name: "Language" }).click();
  await page.getByRole("menuitemradio", { name: "Français" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");

  await page.reload();

  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  await expect(page.getByRole("button", { name: "Langue" })).toBeVisible();
});
