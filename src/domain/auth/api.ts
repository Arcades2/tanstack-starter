import {
  type MutationFunctionContext,
  mutationOptions,
  queryOptions,
} from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";
import { getRequestHeaders } from "@tanstack/react-start/server";
import { authClient } from "./client";
import { type AuthClientError, authAppError } from "./errors";
import { auth } from "./instance.server";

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

// What the forms hand over: the output of their schema, already trimmed.
// better-auth validates it again on the server, with its own rules.
type SignUpInput = { name: string; email: string; password: string };
type SignInInput = { email: string; password: string };
type UpdateNameInput = { name: string };
type ChangePasswordInput = { currentPassword: string; newPassword: string };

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
