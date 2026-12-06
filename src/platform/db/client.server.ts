import { env } from "@/platform/env.server";
import { createDatabase } from "./database.server";

// Lives as long as the function instance and is never closed (no
// pool.end()): a warm instance reuses its connections.
export const db = createDatabase(env.NETLIFY_DB_URL, env.NETLIFY_DB_DRIVER);
