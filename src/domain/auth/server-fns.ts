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

// The current session, or null. Not a guard: a server function that needs a
// user lists authMiddleware.
export const getSessionFn = createServerFn().handler(() =>
  auth.api.getSession({ headers: getRequestHeaders() }),
);

// The signed-in user, as the session carries it.
export type SessionUser = NonNullable<
  Awaited<ReturnType<typeof getSessionFn>>
>["user"];

// What the auth pages offer besides the email and password: set by the env.
export const getAuthMethodsFn = createServerFn().handler(() => authMethods);

// The administration's list of users, newest first.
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
      users: result.users.map(({ id, name, email, role }) => ({
        id,
        name,
        email,
        role: role ?? null,
      })),
    };
  });

export type AdminUser = Awaited<
  ReturnType<typeof listUsersFn>
>["users"][number];

// Changes a user's role, then revokes their sessions. Server functions
// behind requirePermission see the new role at once; elsewhere the session
// cookie cache keeps the old session and role on the user's devices for up
// to 5 minutes, then they sign in again with the new role. better-auth
// writes outside our transaction, so no transactionMiddleware. An admin
// cannot change their own role, so the last admin cannot lock everyone out.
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
