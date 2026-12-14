import { test as base } from "@playwright/test";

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
