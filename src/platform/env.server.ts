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

function defaultLogLevel() {
  if (process.env.VITEST) {
    return "silent";
  }
  return import.meta.env.DEV ? "debug" : "info";
}

// The only reader of process.env. Every variable is listed in
// runtimeEnvStrict, so a build-time replacement (define) reaches it.
export const env = createEnv({
  server: {
    // Netlify's deploy context (production, deploy-preview, branch-deploy,
    // dev), frozen into the bundle at build time by vite.config.ts: Netlify
    // sets CONTEXT only during the build. Anything else, absent included,
    // counts as "not production".
    NETLIFY_CONTEXT: v.optional(v.string()),
    LOG_LEVEL: v.picklist(logLevels),
    // Set by Netlify Database in production; the compose Postgres locally.
    NETLIFY_DB_URL: v.pipe(v.string(), v.url()),
    // "server" switches the adapter to node-postgres, required against a
    // plain Postgres. Netlify leaves it unset: Neon's serverless driver.
    NETLIFY_DB_DRIVER: v.optional(
      v.picklist(["server", "serverless"]),
      "serverless",
    ),
    // Picks the mailer (platform/mailer.server): Resend when its key is set
    // (Netlify), else SMTP (Mailpit in the compose).
    RESEND_API_KEY: v.optional(v.string()),
    SMTP_URL: v.optional(v.pipe(v.string(), v.url())),
    // The sender, "Name <address>"; a domain verified on Resend in
    // production. Required with RESEND_API_KEY.
    MAIL_FROM: v.optional(v.string()),
    // Signs better-auth's cookies and tokens: 32 random bytes or more
    // (`openssl rand -base64 32`), one per Netlify context.
    BETTER_AUTH_SECRET: v.pipe(v.string(), v.minLength(32)),
    // The app's public URL, frozen into the bundle by vite.config.ts from
    // Netlify's build variables: the links of auth emails point there.
    // Absent locally, where any localhost port is accepted.
    SITE_URL: v.optional(v.pipe(v.string(), v.url())),
    // "false" closes sign-up: only existing accounts can sign in.
    AUTH_SIGN_UP: v.optional(
      v.pipe(
        v.picklist(["true", "false"]),
        v.transform((value) => value === "true"),
      ),
      "true",
    ),
    // Turn on "Continue with Google" when both are set: an OAuth client of
    // the Google Cloud console, whose redirect URI is
    // <SITE_URL>/api/auth/callback/google.
    GOOGLE_CLIENT_ID: v.optional(v.string()),
    GOOGLE_CLIENT_SECRET: v.optional(v.string()),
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
  },
  emptyStringAsUndefined: true,
});

export const isProduction = env.NETLIFY_CONTEXT === "production";
