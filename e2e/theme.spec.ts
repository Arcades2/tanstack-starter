import { expect, type Page } from "@playwright/test";
import { test } from "./fixtures";

// Without the app's bundles, only the inline script in <head> can set the
// theme: what these pages show is what the first paint shows.
async function blockBundles(page: Page) {
  await page.route("**/assets/*.js", (route) => route.abort());
}

const html = (page: Page) => page.locator("html");

test.describe("before the app loads", () => {
  // The bundles are blocked: the page never hydrates.
  test.use({ waitForHydration: false });

  test("a stored theme applies before the app loads", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("theme", "dark"));
    await blockBundles(page);

    await page.goto("/");

    await expect(html(page)).toHaveClass(/\bdark\b/);
  });

  test("the system theme follows the browser", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await blockBundles(page);

    await page.goto("/");

    await expect(html(page)).toHaveClass(/\bdark\b/);
  });
});

test("the chosen theme survives a reload", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");

  await page.getByRole("button", { name: "Theme" }).click();
  await page.getByRole("menuitemradio", { name: "Dark" }).click();
  await expect(html(page)).toHaveClass(/\bdark\b/);

  await page.reload();

  await expect(html(page)).toHaveClass(/\bdark\b/);
});
