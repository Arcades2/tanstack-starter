import {
  type MutationFunctionContext,
  mutationOptions,
} from "@tanstack/react-query";
import { authClient } from "./client";
import { adminHome, signedInHome } from "./constants";
import { type AuthClientError, authAppError } from "./errors";
import { authQueries } from "./queries";
import type { SetRoleInput } from "./schemas";
import { setRoleFn } from "./server-fns";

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
      mutationFn: async (input: SignInInput) =>
        unwrap(
          await authClient.signIn.email({
            ...input,
            callbackURL: signedInHome,
          }),
        ),
    }),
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
  impersonate: () =>
    mutationOptions({
      mutationFn: async (input: ImpersonateInput) => {
        unwrap(await authClient.admin.impersonateUser(input));
        window.location.assign(signedInHome);
      },
    }),
  stopImpersonating: () =>
    mutationOptions({
      onError: (_error, _variables, _onMutateResult, { client }) => {
        client.removeQueries({ queryKey: authQueries.session().queryKey });
      },
      mutationFn: async () => {
        unwrap(await authClient.admin.stopImpersonating());
        window.location.assign(adminHome);
      },
    }),
};

type SignUpInput = { name: string; email: string; password: string };
type SignInInput = { email: string; password: string };
type UpdateNameInput = { name: string };
type ChangePasswordInput = { currentPassword: string; newPassword: string };
type RequestPasswordResetInput = { email: string };
type ImpersonateInput = { userId: string };
type ResetPasswordInput = { token: string; newPassword: string };

const resetPasswordPath = "/reset-password";

function refreshAuth(
  _data: unknown,
  _error: unknown,
  _variables: unknown,
  _onMutateResult: unknown,
  { client }: MutationFunctionContext,
) {
  return client.invalidateQueries({ queryKey: authQueries.all() });
}

function forgetSession(
  _data: unknown,
  _error: unknown,
  _variables: unknown,
  _onMutateResult: unknown,
  { client }: MutationFunctionContext,
) {
  client.removeQueries({ queryKey: authQueries.all() });
}

function unwrap<T>(
  result: { data: T; error: null } | { data: null; error: AuthClientError },
): T {
  if (result.error) {
    throw authAppError(result.error);
  }
  return result.data;
}
