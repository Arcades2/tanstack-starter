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

export const sessionQueryOptions = queryOptions({
  queryKey: [...authQueryKey, "session"],
  queryFn: () => getSessionFn(),
});

// What the forms hand over: the output of their schema, already trimmed.
// better-auth validates it again on the server, with its own rules.
type SignUpInput = { name: string; email: string; password: string };
type SignInInput = { email: string; password: string };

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
