// Fills the local database for development (`make db-seed`): an admin to
// sign in with, and made-up users, the same on every run. Refuses any
// database but the compose one, so it never runs in production.
import { runnerImport } from "vite";

const url = new URL(process.env.NETLIFY_DB_URL ?? "");
if (url.hostname !== "db") {
  throw new Error(
    `Refusing to seed a database outside compose: ${url.hostname}`,
  );
}

// The seed goes through the app's own better-auth instance, which only Vite
// can load (the @/ alias, .tsx email templates).
const { module } = await runnerImport<typeof import("./dev-data.ts")>(
  "./scripts/db/dev-data.ts",
  { configFile: false, resolve: { tsconfigPaths: true }, logLevel: "warn" },
);
const admin = await module.seedDevData();
process.stdout.write(`Seeded. Sign in as ${admin.email} / ${admin.password}\n`);
// The app's database pool is never closed (src/platform/db/client.server.ts).
process.exit(0);
