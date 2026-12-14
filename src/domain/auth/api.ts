import {
  type MutationFunctionContext,
  mutationOptions,
  queryOptions,
} from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";
import { getRequestHeaders } from "@tanstack/react-start/server";
import { APIError } from "better-auth/api";
import * as v from "valibot";
import { AppError, errorMessage } from "@/lib/app-error";
import { pageError } from "@/lib/page-error";
import { validate } from "@/lib/validate";
import { authMiddleware, requirePermission } from "@/middleware/auth";
import { log } from "@/platform/logger.server";
import { authClient } from "./client";
import {
  type AuthClientError,
  authAppError,
  socialSignInAppError,
} from "./errors";
import { auth, authMethods } from "./instance.server";
import {
  hasPermission,
  type Permissions,
  type Role,
  roles,
} from "./permissions";

// Every query of the feature starts with it: signing in or out resets them
// all.
export const authQueryKey = ["auth"] as const;

// Where a signed-in user lands, and where the verification link signs in.
export const signedInHome = "/home";

// The current session, or null. Not a guard: a server function that needs a
// user lists authMiddleware.
export const getSessionFn = createServerFn().handler(() =>
  auth.api.getSession({ headers: getRequestHeaders() }),
);

// The signed-in user, as the session carries it.
export type SessionUser = NonNullable<
  Awaited<ReturnType<typeof getSessionFn>>
>["user"];

export const sessionQueryOptions = queryOptions({
  queryKey: [...authQueryKey, "session"],
  queryFn: () => getSessionFn(),
});

// What the auth pages offer besides the email and password: set by the env,
// so read once.
export const getAuthMethodsFn = createServerFn().handler(() => authMethods);

export const authMethodsQueryOptions = queryOptions({
  queryKey: [...authQueryKey, "methods"],
  queryFn: () => getAuthMethodsFn(),
  staleTime: Number.POSITIVE_INFINITY,
});

// What the forms hand over: the output of their schema, already trimmed.
// better-auth validates it again on the server, with its own rules.
type SignUpInput = { name: string; email: string; password: string };
type SignInInput = { email: string; password: string };
type UpdateNameInput = { name: string };
type ChangePasswordInput = { currentPassword: string; newPassword: string };
type RequestPasswordResetInput = { email: string };
type ResetPasswordInput = { token: string; newPassword: string };

// The page the reset password email leads to, through better-auth, which
// adds `?token=` to a valid link only.
const resetPasswordPath = "/reset-password";

export const signUpMutationOptions = mutationOptions({
  mutationKey: [...authQueryKey, "sign-up"],
  mutationFn: async (input: SignUpInput) =>
    unwrap(
      await authClient.signUp.email({ ...input, callbackURL: signedInHome }),
    ),
});

export const signInMutationOptions = mutationOptions({
  mutationKey: [...authQueryKey, "sign-in"],
  onSettled: forgetSession,
  // callbackURL is where the link of the new verification email leads, when
  // the address is not verified yet.
  mutationFn: async (input: SignInInput) =>
    unwrap(
      await authClient.signIn.email({ ...input, callbackURL: signedInHome }),
    ),
});

// Leaves for Google, then comes back signed in to `callbackURL`, or to the
// sign-in page with `?error=` (googleSignInErrorMessage), still set to
// return to `callbackURL`. better-auth answers with Google's URL: the client
// has no redirect plugin (client.ts), so this leaves the app itself.
export const signInWithGoogleMutationOptions = mutationOptions({
  mutationKey: [...authQueryKey, "sign-in-google"],
  mutationFn: async ({ callbackURL }: { callbackURL: string }) => {
    const result = unwrap(
      await authClient.signIn.social({
        provider: "google",
        callbackURL,
        errorCallbackURL: `/sign-in?${new URLSearchParams({ redirect: callbackURL })}`,
      }),
    );
    if (result !== null && "url" in result && result.url) {
      window.location.assign(result.url);
    }
  },
});

// What the sign-in page says when Google sent the user back with `?error=`.
export function googleSignInErrorMessage(code: string): string {
  return errorMessage(socialSignInAppError(code));
}

// Sends the reset password email, if the address has an account: the answer
// is the same either way.
export const requestPasswordResetMutationOptions = mutationOptions({
  mutationKey: [...authQueryKey, "request-password-reset"],
  mutationFn: async (input: RequestPasswordResetInput) =>
    unwrap(
      await authClient.requestPasswordReset({
        ...input,
        redirectTo: resetPasswordPath,
      }),
    ),
});

// Sets the new password and signs the user out everywhere; they sign in
// again with it.
export const resetPasswordMutationOptions = mutationOptions({
  mutationKey: [...authQueryKey, "reset-password"],
  onSettled: forgetSession,
  mutationFn: async (input: ResetPasswordInput) =>
    unwrap(await authClient.resetPassword(input)),
});

export const signOutMutationOptions = mutationOptions({
  mutationKey: [...authQueryKey, "sign-out"],
  onSettled: forgetSession,
  mutationFn: async () => unwrap(await authClient.signOut()),
});

export const updateNameMutationOptions = mutationOptions({
  mutationKey: [...authQueryKey, "update-name"],
  onSettled: refreshSession,
  mutationFn: async (input: UpdateNameInput) =>
    unwrap(await authClient.updateUser(input)),
});

export const changePasswordMutationOptions = mutationOptions({
  mutationKey: [...authQueryKey, "change-password"],
  onSettled: refreshSession,
  // Whoever knew the old password is signed out of every other device. This
  // device gets a new session.
  mutationFn: async (input: ChangePasswordInput) =>
    unwrap(
      await authClient.changePassword({ ...input, revokeOtherSessions: true }),
    ),
});

// Signs the user out of every device, this one included.
export const revokeSessionsMutationOptions = mutationOptions({
  mutationKey: [...authQueryKey, "revoke-sessions"],
  onSettled: forgetSession,
  mutationFn: async () => unwrap(await authClient.revokeSessions()),
});

// Refuses a page to a user whose roles lack the permissions: the ErrorView's
// access denied, with status 403 during SSR. Call it in the page's
// beforeLoad. A convenience, like the _protected guard: the page's server
// functions check the same permissions themselves (requirePermission).
export function requirePagePermission(
  user: SessionUser,
  permissions: Permissions,
): void {
  if (!hasPermission(user, permissions)) {
    throw pageError("FORBIDDEN");
  }
}

// The administration's list of users: a page of them, newest first,
// optionally only those whose email contains `search`.
export const usersPageSize = 20;

const listUsersSchema = v.object({
  page: v.pipe(v.number(), v.integer(), v.minValue(1)),
  search: v.string(),
});

export type UsersSearch = v.InferOutput<typeof listUsersSchema>;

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

export const usersQueryOptions = (search: UsersSearch) =>
  queryOptions({
    queryKey: [...authQueryKey, "users", search],
    queryFn: () => listUsersFn({ data: search }),
  });

// Every role, in the order the administration offers them.
export const roleNames = Object.keys(roles) as Array<Role>;

const setRoleSchema = v.object({
  userId: v.pipe(v.string(), v.uuid()),
  role: v.picklist(roleNames),
});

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

export const setRoleMutationOptions = mutationOptions({
  mutationKey: [...authQueryKey, "set-role"],
  onSettled: refreshSession,
  mutationFn: (input: v.InferOutput<typeof setRoleSchema>) =>
    setRoleFn({ data: input }),
});

// The session's user changed: the pages that show it read it again.
function refreshSession(
  _data: unknown,
  _error: unknown,
  _variables: unknown,
  _onMutateResult: unknown,
  { client }: MutationFunctionContext,
) {
  return client.invalidateQueries({ queryKey: authQueryKey });
}

// The next beforeLoad asks the server who is signed in.
function forgetSession(
  _data: unknown,
  _error: unknown,
  _variables: unknown,
  _onMutateResult: unknown,
  { client }: MutationFunctionContext,
) {
  client.removeQueries({ queryKey: authQueryKey });
}

// The client returns its refusals; a mutation throws them as an AppError.
function unwrap<T>(
  result: { data: T; error: null } | { data: null; error: AuthClientError },
): T {
  if (result.error) {
    throw authAppError(result.error);
  }
  return result.data;
}
