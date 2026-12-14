import { expect } from "@playwright/test";
import { test } from "./fixtures";

test("an unknown URL renders the 404 page in the public layout", async ({
  page,
}) => {
  const response = await page.goto("/no-such-page");

  expect(response?.status()).toBe(404);
  await expect(
    page.getByRole("heading", { name: "Page not found" }),
  ).toBeVisible();
  await expect(page.getByRole("banner")).toBeVisible();

  await page.getByRole("link", { name: "Back home" }).click();

  await expect(page).toHaveURL("/");
});
