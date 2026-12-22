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
import { redactEmails } from "@/lib/redact-emails";
import { getLocale } from "@/paraglide/runtime";
import { runInBackground } from "@/platform/background.server";
import { type PurgeCdnCache, purgeCdnCache } from "@/platform/cdn-cache.server";
import { db } from "@/platform/db/client.server";
import type { Db, Tx } from "@/platform/db/database.server";
import * as schema from "@/platform/db/schema/auth";
import { env } from "@/platform/env.server";
import { log } from "@/platform/logger.server";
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

export const authMethods = { google: googleProvider !== undefined };

export function createAuth(dependencies: {
  db: Db | Tx;
  purgeCdnCache: PurgeCdnCache;
}) {
  const purgeAfterWrite = () => {
    dependencies.purgeCdnCache();
    return Promise.resolve();
  };

  return betterAuth({
    database: drizzleAdapter(dependencies.db, { provider: "pg", schema }),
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
    databaseHooks: {
      user: {
        update: { after: purgeAfterWrite },
        delete: { after: purgeAfterWrite },
      },
    },
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        const forbidden = pathsForbiddenWhileImpersonating.has(ctx.path);
        if (!forbidden && ctx.path !== "/sign-out") {
          return;
        }
        const current = await getSessionFromCtx(ctx);
        if (forbidden && current?.session.impersonatedBy) {
          throw new APIError("FORBIDDEN", {
            code: "FORBIDDEN_WHILE_IMPERSONATING",
            message: "Not allowed while impersonating a user.",
          });
        }
      }),
      after: createAuthMiddleware((ctx) => {
        const { returned, session, newSession } = ctx.context;
        if (isAPIError(returned)) {
          return Promise.resolve();
        }
        if (ctx.path === "/admin/impersonate-user") {
          logImpersonation("auth.impersonation_started", newSession);
        }
        if (pathsEndingImpersonation.has(ctx.path)) {
          logImpersonation("auth.impersonation_stopped", session);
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
}

export const auth = createAuth({ db, purgeCdnCache });

export type Session = typeof auth.$Infer.Session;

const pathsForbiddenWhileImpersonating = new Set([
  "/change-password",
  "/revoke-session",
  "/revoke-sessions",
  "/revoke-other-sessions",
  "/change-email",
  "/delete-user",
]);

const pathsEndingImpersonation = new Set([
  "/admin/stop-impersonating",
  "/sign-out",
]);

function logImpersonation(
  event: "auth.impersonation_started" | "auth.impersonation_stopped",
  impersonation: ImpersonationSession | null,
) {
  if (impersonation?.session.impersonatedBy) {
    log.info(event, {
      adminId: impersonation.session.impersonatedBy,
      userId: impersonation.user.id,
    });
  }
}

type ImpersonationSession = {
  session: Record<string, unknown>;
  user: { id: string };
};
