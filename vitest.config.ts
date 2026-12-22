import { defineConfig } from "vitest/config";

// Integration tests run on the compose services: readers and operations of
// domain/ called with a tx and the transaction machinery of platform/db/ on Postgres,
// the SMTP mailer on Mailpit, the spam check on src/test/mock-server.ts.
const integration = [
  "src/test/domain/**/*.test.ts",
  "src/test/platform/db/**/*.test.ts",
  "src/test/platform/smtp-mailer.server.test.ts",
  "src/test/platform/spam-check.server.test.ts",
];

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
          setupFiles: ["src/test/mock-server.ts"],
        },
      },
    ],
  },
});
