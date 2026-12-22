import { defineConfig, devices } from "@playwright/test";
import { e2eDatabaseUrl } from "./e2e/database";

const port = 4173;

// The tests run in the app container; the browsers run in the playwright
// service (`make test-e2e`), which reaches this container's localhost through
// `exposeNetwork`.
export default defineConfig({
  testDir: "e2e",
  globalSetup: "./e2e/global-setup.ts",
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: `http://localhost:${port}`,
    trace: "retain-on-failure",
    connectOptions: {
      wsEndpoint: "ws://playwright:3000/",
      exposeNetwork: "<loopback>",
    },
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  // `pnpm test:e2e` builds first; this serves that production build, on the
  // e2e database. Emails go to Mailpit (SMTP_URL of the compose).
  webServer: {
    command: `vite preview --host 0.0.0.0 --port ${port} --strictPort`,
    url: `http://localhost:${port}`,
    reuseExistingServer: false,
    env: { NETLIFY_DB_URL: e2eDatabaseUrl },
  },
});
