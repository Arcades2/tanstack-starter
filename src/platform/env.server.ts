import { createEnv } from "@t3-oss/env-core";
import type { LevelWithSilent } from "pino";
import * as v from "valibot";

const logLevels = [
  "fatal",
  "error",
  "warn",
  "info",
  "debug",
  "trace",
  "silent",
] as const satisfies ReadonlyArray<LevelWithSilent>;

export const env = createEnv({
  server: {
    NETLIFY_CONTEXT: v.optional(v.string()),
    LOG_LEVEL: v.picklist(logLevels),
    NETLIFY_DB_URL: v.pipe(v.string(), v.url()),
    NETLIFY_DB_DRIVER: v.optional(
      v.picklist(["server", "serverless"]),
      "serverless",
    ),
    RESEND_API_KEY: v.optional(v.string()),
    SMTP_URL: v.optional(v.pipe(v.string(), v.url())),
    MAIL_FROM: v.optional(v.string()),
    // Signs better-auth's cookies and tokens: 32 random bytes or more
    // (`openssl rand -base64 32`), one per Netlify context.
    BETTER_AUTH_SECRET: v.pipe(v.string(), v.minLength(32)),
    SITE_URL: v.optional(v.pipe(v.string(), v.url())),
    AUTH_SIGN_UP: v.optional(
      v.pipe(
        v.picklist(["true", "false"]),
        v.transform((value) => value === "true"),
      ),
      "true",
    ),
    GOOGLE_CLIENT_ID: v.optional(v.string()),
    GOOGLE_CLIENT_SECRET: v.optional(v.string()),
    SENTRY_DSN: v.optional(v.pipe(v.string(), v.url())),
  },
  runtimeEnvStrict: {
    NETLIFY_CONTEXT: process.env.NETLIFY_CONTEXT,
    LOG_LEVEL: process.env.LOG_LEVEL ?? defaultLogLevel(),
    NETLIFY_DB_URL: process.env.NETLIFY_DB_URL,
    NETLIFY_DB_DRIVER: process.env.NETLIFY_DB_DRIVER,
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    SMTP_URL: process.env.SMTP_URL,
    MAIL_FROM: process.env.MAIL_FROM,
    BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET,
    SITE_URL: process.env.SITE_URL,
    AUTH_SIGN_UP: process.env.AUTH_SIGN_UP,
    GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET,
    SENTRY_DSN: process.env.SENTRY_DSN,
  },
  emptyStringAsUndefined: true,
});

export const isProduction = env.NETLIFY_CONTEXT === "production";

export const isDeployed =
  env.NETLIFY_CONTEXT !== undefined && env.NETLIFY_CONTEXT !== "dev";

function defaultLogLevel() {
  if (process.env.VITEST) {
    return "silent";
  }
  return import.meta.env.DEV ? "debug" : "info";
}
