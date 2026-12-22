import { mutationOptions } from "@tanstack/react-query";
import { authClient } from "./client";
import { adminHome, signedInHome } from "./constants";
import { type AuthClientError, authAppError } from "./errors";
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
      meta: { queries: "remove" },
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
      meta: { queries: "keep" },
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
      meta: { queries: "remove" },
      mutationFn: async (input: ResetPasswordInput) =>
        unwrap(await authClient.resetPassword(input)),
    }),
  signOut: () =>
    mutationOptions({
      meta: { queries: "remove" },
      mutationFn: async () => unwrap(await authClient.signOut()),
    }),
  updateName: () =>
    mutationOptions({
      mutationFn: async (input: UpdateNameInput) =>
        unwrap(await authClient.updateUser(input)),
    }),
  changePassword: () =>
    mutationOptions({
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
      meta: { queries: "remove" },
      mutationFn: async () => unwrap(await authClient.revokeSessions()),
    }),
  setRole: () =>
    mutationOptions({
      mutationFn: (input: SetRoleInput) => setRoleFn({ data: input }),
    }),
  impersonate: () =>
    mutationOptions({
      meta: { queries: "keep" },
      mutationFn: async (input: ImpersonateInput) => {
        unwrap(await authClient.admin.impersonateUser(input));
        window.location.assign(signedInHome);
      },
    }),
  stopImpersonating: () =>
    mutationOptions({
      meta: { queries: "keep" },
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

function unwrap<T>(
  result: { data: T; error: null } | { data: null; error: AuthClientError },
): T {
  if (result.error) {
    throw authAppError(result.error);
  }
  return result.data;
}
