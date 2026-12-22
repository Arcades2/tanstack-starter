import { runnerImport } from "vite";

const url = new URL(process.env.NETLIFY_DB_URL ?? "");
if (url.hostname !== "db") {
  throw new Error(
    `Refusing to seed a database outside compose: ${url.hostname}`,
  );
}

const { module } = await runnerImport<typeof import("./dev-data.ts")>(
  "./scripts/db/dev-data.ts",
  { configFile: false, resolve: { tsconfigPaths: true }, logLevel: "warn" },
);
const admin = await module.seedDevData();
process.stdout.write(`Seeded. Sign in as ${admin.email} / ${admin.password}\n`);
process.exit(0);
