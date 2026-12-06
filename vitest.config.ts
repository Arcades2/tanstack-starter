import { defineConfig } from "vitest/config";

// Integration tests run on Postgres: operations of domain/ called with a
// tx, and the transaction machinery of platform/db/.
const integration = ["src/domain/**/*.test.ts", "src/platform/db/**/*.test.ts"];

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          include: ["src/**/*.test.{ts,tsx}"],
          exclude: integration,
        },
      },
      {
        extends: true,
        test: {
          name: "integration",
          include: integration,
          globalSetup: ["src/test/global-setup.ts"],
        },
      },
    ],
  },
});
