import {
  type MutationFunctionContext,
  mutationOptions,
} from "@tanstack/react-query";
import { authClient } from "./client";
import { signedInHome } from "./constants";
import { type AuthClientError, authAppError } from "./errors";
import { authQueries } from "./queries";
import type { SetRoleInput } from "./schemas";
import { setRoleFn } from "./server-fns";

// Every write of the feature. The ones that go through the better-auth
// client take the output of their form's schema, already trimmed;
// better-auth validates it again on the server, with its own rules.
export const authMutations = {
  signUp: () =>
    mutationOptions({
      mutationFn: async (input: SignUpInput) =>
        unwrap(
          await authClient.signUp.email({
            ...input,
            callbackURL: signedInHome,
          }),
        ),
    }),
  signIn: () =>
    mutationOptions({
      onSettled: forgetSession,
      // callbackURL is where the link of the new verification email leads,
      // when the address is not verified yet.
      mutationFn: async (input: SignInInput) =>
        unwrap(
          await authClient.signIn.email({
            ...input,
            callbackURL: signedInHome,
          }),
        ),
    }),
  // Leaves for Google, then comes back signed in to `callbackURL`, or to the
  // sign-in page with `?error=` (googleSignInErrorMessage), still set to
  // return to `callbackURL`. better-auth answers with Google's URL: the
  // client has no redirect plugin (client.ts), so this leaves the app
  // itself.
  signInWithGoogle: () =>
    mutationOptions({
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
    }),
  // Sends the reset password email, if the address has an account: the
  // answer is the same either way.
  requestPasswordReset: () =>
    mutationOptions({
      mutationFn: async (input: RequestPasswordResetInput) =>
        unwrap(
          await authClient.requestPasswordReset({
            ...input,
            redirectTo: resetPasswordPath,
          }),
        ),
    }),
  // Sets the new password and signs the user out everywhere; they sign in
  // again with it.
  resetPassword: () =>
    mutationOptions({
      onSettled: forgetSession,
      mutationFn: async (input: ResetPasswordInput) =>
        unwrap(await authClient.resetPassword(input)),
    }),
  signOut: () =>
    mutationOptions({
      onSettled: forgetSession,
      mutationFn: async () => unwrap(await authClient.signOut()),
    }),
  updateName: () =>
    mutationOptions({
      onSettled: refreshAuth,
      mutationFn: async (input: UpdateNameInput) =>
        unwrap(await authClient.updateUser(input)),
    }),
  // Whoever knew the old password is signed out of every other device. This
  // device gets a new session.
  changePassword: () =>
    mutationOptions({
      onSettled: refreshAuth,
      mutationFn: async (input: ChangePasswordInput) =>
        unwrap(
          await authClient.changePassword({
            ...input,
            revokeOtherSessions: true,
          }),
        ),
    }),
  // Signs the user out of every device, this one included.
  revokeSessions: () =>
    mutationOptions({
      onSettled: forgetSession,
      mutationFn: async () => unwrap(await authClient.revokeSessions()),
    }),
  setRole: () =>
    mutationOptions({
      onSettled: refreshAuth,
      mutationFn: (input: SetRoleInput) => setRoleFn({ data: input }),
    }),
};

type SignUpInput = { name: string; email: string; password: string };
type SignInInput = { email: string; password: string };
type UpdateNameInput = { name: string };
type ChangePasswordInput = { currentPassword: string; newPassword: string };
type RequestPasswordResetInput = { email: string };
type ResetPasswordInput = { token: string; newPassword: string };

// The page the reset password email leads to, through better-auth, which
// adds `?token=` to a valid link only.
const resetPasswordPath = "/reset-password";

// What auth shows changed (the session's user, a role in the users list):
// the pages that show it read it again.
function refreshAuth(
  _data: unknown,
  _error: unknown,
  _variables: unknown,
  _onMutateResult: unknown,
  { client }: MutationFunctionContext,
) {
  return client.invalidateQueries({ queryKey: authQueries.all() });
}

// The next beforeLoad asks the server who is signed in.
function forgetSession(
  _data: unknown,
  _error: unknown,
  _variables: unknown,
  _onMutateResult: unknown,
  { client }: MutationFunctionContext,
) {
  client.removeQueries({ queryKey: authQueries.all() });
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
