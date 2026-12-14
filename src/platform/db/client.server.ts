import { env } from "@/platform/env.server";
import { createDatabase } from "./database.server";

export const db = createDatabase(env.NETLIFY_DB_URL, env.NETLIFY_DB_DRIVER);
