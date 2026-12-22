import { expect } from "@playwright/test";
import { siteConfig } from "@/lib/site-config";
import { test } from "./fixtures";

test("the home page renders", async ({ page }) => {
  await page.goto("/");

  await expect(
    page.getByRole("heading", { name: siteConfig.name }),
  ).toBeVisible();
});
