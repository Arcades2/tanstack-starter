import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    include: ["src/**/*.test.{ts,tsx}"],
    // Until the first test lands; e2e/ belongs to Playwright.
    passWithNoTests: true,
  },
});
