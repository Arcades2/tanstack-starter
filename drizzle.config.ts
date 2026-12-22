import { defineConfig } from "drizzle-kit";

// Migrations are SQL files committed under netlify/database/migrations:
// Netlify applies them before publishing a deploy, `make db-migrate` applies
// them locally. Never `drizzle-kit push`.
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/platform/db/schema",
  out: "./netlify/database/migrations",
  dbCredentials: { url: process.env.NETLIFY_DB_URL ?? "" },
});
