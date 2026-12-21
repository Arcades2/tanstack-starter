import { createMiddleware } from "@tanstack/react-start";
import { getRequestHeaders } from "@tanstack/react-start/server";
import { auth } from "@/domain/auth/instance.server";
import type { Permissions } from "@/domain/auth/permissions";
import { AppError } from "@/lib/app-error";
import { setRequestUser } from "@/platform/request-context.server";
import { userHasPermission } from "./user-has-permission.server";

export const authMiddleware = createMiddleware({ type: "function" }).server(
  async ({ next }) => {
    const session = await auth.api.getSession({
      headers: getRequestHeaders(),
    });
    if (!session) {
      throw new AppError("UNAUTHENTICATED");
    }
    setRequestUser({
      userId: session.user.id,
      impersonatorId: session.session.impersonatedBy ?? undefined,
    });
    return next({ context: { session } });
  },
);

export const optionalAuthMiddleware = createMiddleware({
  type: "function",
}).server(async ({ next }) => {
  const session = await auth.api.getSession({
    headers: getRequestHeaders(),
  });
  if (session) {
    setRequestUser({
      userId: session.user.id,
      impersonatorId: session.session.impersonatedBy ?? undefined,
    });
  }
  return next({ context: { session } });
});

export const forbidImpersonation = createMiddleware({ type: "function" })
  .middleware([authMiddleware])
  .server(({ context: { session }, next }) => {
    if (session.session.impersonatedBy) {
      throw new AppError("FORBIDDEN");
    }
    return next();
  });

export function requirePermission(permissions: Permissions) {
  return createMiddleware({ type: "function" }).server(async ({ next }) => {
    const success = await userHasPermission(permissions);
    if (!success) {
      throw new AppError("FORBIDDEN");
    }
    return next();
  });
}
