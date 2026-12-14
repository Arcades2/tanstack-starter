import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { admin } from "better-auth/plugins/admin";
import { tanstackStartCookies } from "better-auth/tanstack-start";
import { renderAuthVerifyEmail } from "@/emails/auth-verify-email";
import { getLocale } from "@/paraglide/runtime";
import { runInBackground } from "@/platform/background.server";
import { db } from "@/platform/db/client.server";
import * as schema from "@/platform/db/schema/auth";
import { env } from "@/platform/env.server";
import { log, redactEmails } from "@/platform/logger.server";
import { sendEmail } from "@/platform/mailer.server";
import { ac, defaultRole, roles } from "./permissions";
import { passwordMinLength } from "./rules";

export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: "pg", schema }),
  secret: env.BETTER_AUTH_SECRET,
  // The links of auth emails point there. Locally there is no SITE_URL: the
  // dev server (3000) and the e2e build (4173) both answer on localhost, and
  // a call outside any request (the dev seed) falls back to the dev server.
  baseURL: env.SITE_URL ?? {
    allowedHosts: ["localhost:*"],
    protocol: "http",
    fallback: "http://localhost:3000",
  },
  emailAndPassword: {
    enabled: true,
    disableSignUp: !env.AUTH_SIGN_UP,
    requireEmailVerification: true,
    minPasswordLength: passwordMinLength,
  },
  emailVerification: {
    sendOnSignUp: true,
    // Signing in before verifying sends a fresh link.
    sendOnSignIn: true,
    autoSignInAfterVerification: true,
    // Called while the request runs, then left to backgroundTasks: the
    // locale is read before the first await.
    sendVerificationEmail: async ({ user, url }) => {
      const locale = getLocale();
      const email = await renderAuthVerifyEmail({ url, locale });
      await sendEmail({ ...email, to: user.email, userId: user.id });
    },
  },
  session: {
    // The session is read from a signed cookie for 5 minutes before the
    // database is asked again: a revoked session lives that long at most.
    cookieCache: { enabled: true, maxAge: 5 * 60 },
  },
  // In the database, so every function instance counts the same attempts.
  rateLimit: { enabled: true, storage: "database" },
  logger: {
    // LOG_LEVEL filters, in our logger.
    level: "debug",
    // better-auth writes sentences, the one exception to "ids only"
    // (docs/conventions/logging.md); some carry the user's address.
    log: (level, message, ...args) => {
      const fields = { message: redactEmails(message) };
      if (level === "error") {
        log.error(
          "auth.library_error_reported",
          args.find((arg) => arg instanceof Error),
          fields,
        );
        return;
      }
      log[level]("auth.library_reported", fields);
    },
  },
  advanced: {
    // better-auth generates its own ids (UUID v4), not generateId: a custom
    // function would make its tables' ids text and drop the deterministic
    // ids that make its verification rows single use.
    database: { generateId: "uuid" },
    // The client's address on Netlify, which the rate limit counts by.
    // Locally there is none: every request shares one bucket.
    ipAddress: { ipAddressHeaders: ["x-nf-client-connection-ip"] },
    // Its emails leave after the response.
    backgroundTasks: { handler: runInBackground },
  },
  plugins: [
    // Roles, the users' list and impersonation, on the permissions of
    // permissions.ts.
    admin({ ac, roles, defaultRole }),
    // Sets the cookies of server-side calls (auth.api) on the response. Last.
    tanstackStartCookies(),
  ],
});

export type Session = typeof auth.$Infer.Session;
