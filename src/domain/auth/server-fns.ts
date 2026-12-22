import { createServerFn } from "@tanstack/react-start";
import { getRequestHeaders } from "@tanstack/react-start/server";
import { APIError } from "better-auth/api";
import { AppError } from "@/lib/app-error";
import { validate } from "@/lib/validate";
import { authMiddleware, requirePermission } from "@/middleware/auth";
import { log } from "@/platform/logger.server";
import { usersPageSize } from "./constants";
import { auth, authMethods } from "./instance.server";
import { listUsersSchema, setRoleSchema } from "./schemas";

export const getSessionFn = createServerFn().handler(() =>
  auth.api.getSession({ headers: getRequestHeaders() }),
);

export type SessionUser = NonNullable<
  Awaited<ReturnType<typeof getSessionFn>>
>["user"];

export const getAuthMethodsFn = createServerFn().handler(() => authMethods);

export const listUsersFn = createServerFn()
  .middleware([authMiddleware, requirePermission({ user: ["list"] })])
  .validator(validate(listUsersSchema))
  .handler(async ({ data: { page, search } }) => {
    const result = await auth.api.listUsers({
      headers: getRequestHeaders(),
      query: {
        limit: usersPageSize,
        offset: (page - 1) * usersPageSize,
        sortBy: "createdAt",
        sortDirection: "desc",
        ...(search ? { searchValue: search, searchField: "email" } : {}),
      },
    });
    return {
      total: result.total,
      users: result.users.map(({ id, name, email, role, banned }) => ({
        id,
        name,
        email,
        role: role ?? null,
        banned: banned ?? false,
      })),
    };
  });

export type AdminUser = Awaited<
  ReturnType<typeof listUsersFn>
>["users"][number];

export const setRoleFn = createServerFn({ method: "POST" })
  .middleware([
    authMiddleware,
    requirePermission({ user: ["set-role"], session: ["revoke"] }),
  ])
  .validator(validate(setRoleSchema))
  .handler(async ({ context: { session }, data: { userId, role } }) => {
    if (userId === session.user.id) {
      throw new AppError("auth_error_own_role");
    }
    const headers = getRequestHeaders();
    try {
      await auth.api.setRole({ headers, body: { userId, role } });
    } catch (error) {
      if (error instanceof APIError && error.status === "NOT_FOUND") {
        throw new AppError("NOT_FOUND");
      }
      throw error;
    }
    await auth.api.revokeUserSessions({ headers, body: { userId } });
    log.info("auth.role_changed", { userId, role });
  });
