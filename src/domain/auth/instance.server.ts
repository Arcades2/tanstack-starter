import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "@/platform/db/client.server";
import * as schema from "@/platform/db/schema/auth";

// Minimal for now: enough for its CLI to generate the auth tables
// (`make db-generate`).
export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: "pg", schema }),
  // better-auth generates its own ids (UUID v4), not generateId: a custom
  // function would make its tables' ids text and drop the deterministic ids
  // that make its verification rows single use.
  advanced: { database: { generateId: "uuid" } },
});
