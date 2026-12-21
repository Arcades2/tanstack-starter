import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import {
  APIError,
  createAuthMiddleware,
  getSessionFromCtx,
  isAPIError,
} from "better-auth/api";
import { admin } from "better-auth/plugins/admin";
import { tanstackStartCookies } from "better-auth/tanstack-start";
import { renderAuthResetPassword } from "@/emails/auth-reset-password";
import { renderAuthVerifyEmail } from "@/emails/auth-verify-email";
import { getLocale } from "@/paraglide/runtime";
import { runInBackground } from "@/platform/background.server";
import { db } from "@/platform/db/client.server";
import * as schema from "@/platform/db/schema/auth";
import { env } from "@/platform/env.server";
import { log, redactEmails } from "@/platform/logger.server";
import { sendEmail } from "@/platform/mailer.server";
import { localSiteUrl } from "@/platform/site-url.server";
import { passwordMinLength } from "./constants";
import { ac, adminRoles, defaultRole, roles } from "./permissions";

const googleProvider =
  env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
    ? {
        clientId: env.GOOGLE_CLIENT_ID,
        clientSecret: env.GOOGLE_CLIENT_SECRET,
        disableSignUp: !env.AUTH_SIGN_UP,
      }
    : undefined;

const pathsForbiddenWhileImpersonating = new Set([
  "/change-password",
  "/revoke-session",
  "/revoke-sessions",
  "/revoke-other-sessions",
  "/change-email",
  "/delete-user",
]);

export const authMethods = { google: googleProvider !== undefined };

export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: "pg", schema }),
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.SITE_URL ?? {
    allowedHosts: ["localhost:*"],
    protocol: "http",
    fallback: localSiteUrl,
  },
  emailAndPassword: {
    enabled: true,
    disableSignUp: !env.AUTH_SIGN_UP,
    requireEmailVerification: true,
    minPasswordLength: passwordMinLength,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      const locale = getLocale();
      const email = await renderAuthResetPassword({ url, locale });
      await sendEmail({ ...email, to: user.email, userId: user.id });
    },
  },
  socialProviders: googleProvider ? { google: googleProvider } : {},
  emailVerification: {
    sendOnSignUp: true,
    sendOnSignIn: true,
    autoSignInAfterVerification: true,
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
  rateLimit: { enabled: true, storage: "database" },
  logger: {
    level: "debug",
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
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (!pathsForbiddenWhileImpersonating.has(ctx.path)) {
        return;
      }
      const current = await getSessionFromCtx(ctx);
      if (current?.session.impersonatedBy) {
        throw new APIError("FORBIDDEN", {
          code: "FORBIDDEN_WHILE_IMPERSONATING",
          message: "Not allowed while impersonating a user.",
        });
      }
    }),
    after: createAuthMiddleware((ctx) => {
      const { returned, session: previous, newSession: next } = ctx.context;
      if (previous && next && !isAPIError(returned)) {
        logImpersonation(ctx.path, previous.user.id, next.user.id);
      }
      return Promise.resolve();
    }),
  },
  advanced: {
    database: { generateId: "uuid" },
    ipAddress: { ipAddressHeaders: ["x-nf-client-connection-ip"] },
    backgroundTasks: { handler: runInBackground },
  },
  plugins: [
    admin({ ac, roles, defaultRole, adminRoles }),
    tanstackStartCookies(),
  ],
});

export type Session = typeof auth.$Infer.Session;

function logImpersonation(path: string, fromUserId: string, toUserId: string) {
  if (path === "/admin/impersonate-user") {
    log.info("auth.impersonation_started", {
      adminId: fromUserId,
      userId: toUserId,
    });
  }
  if (path === "/admin/stop-impersonating") {
    log.info("auth.impersonation_stopped", {
      adminId: toUserId,
      userId: fromUserId,
    });
  }
}
