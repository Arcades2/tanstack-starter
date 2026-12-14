import { test as base } from "@playwright/test";

// Every spec imports `test` from here. Its `page.goto` returns once the page
// is hydrated (the root sets `data-hydrated` on <html>): a field filled
// before hydration is reset by it, and a click can land on a server-rendered
// button that does nothing yet. A test that blocks the app's bundles never
// hydrates: it sets `test.use({ waitForHydration: false })`.
export const test = base.extend<{ waitForHydration: boolean }>({
  waitForHydration: [true, { option: true }],
  page: async ({ page, waitForHydration }, use) => {
    if (waitForHydration) {
      const goto = page.goto.bind(page);
      page.goto = async (url, options) => {
        const response = await goto(url, options);
        await page
          .locator("html[data-hydrated]")
          .waitFor({ state: "attached" });
        return response;
      };
    }
    await use(page);
  },
});
