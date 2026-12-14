import { createMiddleware } from "@tanstack/react-start";
import { getRequestHeaders } from "@tanstack/react-start/server";
import { auth } from "@/domain/auth/instance.server";
import type { Permissions } from "@/domain/auth/permissions";
import { AppError } from "@/lib/app-error";
import { setRequestUser } from "@/platform/request-context.server";
import { userHasPermission } from "./user-has-permission.server";

// Puts the signed-in user's session in the context, and their id in every
// log line of the request. Refuses an anonymous call with UNAUTHENTICATED:
// list it on every server function that needs a user.
export const authMiddleware = createMiddleware({ type: "function" }).server(
  async ({ next }) => {
    const session = await auth.api.getSession({
      headers: getRequestHeaders(),
    });
    if (!session) {
      throw new AppError("UNAUTHENTICATED");
    }
    setRequestUser({ userId: session.user.id });
    return next({ context: { session } });
  },
);

// Puts the session in the context, or null for a visitor: for a server
// function anyone may call, whose answer depends on who calls it (an author
// reads their own draft).
export const optionalAuthMiddleware = createMiddleware({
  type: "function",
}).server(async ({ next }) => {
  const session = await auth.api.getSession({
    headers: getRequestHeaders(),
  });
  if (session) {
    setRequestUser({ userId: session.user.id });
  }
  return next({ context: { session } });
});

// Refuses with FORBIDDEN a user whose roles lack the permissions: list it
// after authMiddleware on every server function an action is reserved to.
// better-auth reads the session and the user from the database, past the
// session cookie cache: a revoked session is UNAUTHENTICATED and a role just
// changed applies at once.
export function requirePermission(permissions: Permissions) {
  return createMiddleware({ type: "function" }).server(async ({ next }) => {
    const success = await userHasPermission(permissions);
    if (!success) {
      throw new AppError("FORBIDDEN");
    }
    return next();
  });
}
