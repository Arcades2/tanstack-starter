import { expect } from "@playwright/test";
import { test } from "./fixtures";

test("the home page renders", async ({ page }) => {
  await page.goto("/");

  await expect(
    page.getByRole("heading", { name: "tanstack-starter" }),
  ).toBeVisible();
});
