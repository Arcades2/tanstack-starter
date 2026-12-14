import { AppError, errorMessage } from "@/lib/app-error";

// What the better-auth client returns instead of throwing.
export type AuthClientError = { status: number; code?: string | undefined };

// Turns a refusal of better-auth into the AppError the UI shows, as a toast
// from the MutationCache. The forms check what better-auth would reject as
// invalid, so VALIDATION means they disagree with it.
export function authAppError(error: AuthClientError): AppError {
  // The rate limiter answers 429 without a code.
  if (error.status === 429) {
    return new AppError("auth_error_too_many_attempts");
  }
  switch (error.code) {
    case "INVALID_EMAIL_OR_PASSWORD":
      return new AppError("auth_error_invalid_credentials");
    case "EMAIL_NOT_VERIFIED":
      return new AppError("auth_error_email_not_verified");
    case "EMAIL_PASSWORD_SIGN_UP_DISABLED":
      return new AppError("auth_error_sign_up_closed");
    // The current password given to change it is wrong.
    case "INVALID_PASSWORD":
      return new AppError("auth_error_wrong_current_password");
    // The session ended (revoked from another device, expired): sign in
    // again, then come back.
    case "UNAUTHORIZED":
      return new AppError("UNAUTHENTICATED");
    // The reset password link is unknown, used or past its hour.
    case "INVALID_TOKEN":
      return new AppError("auth_error_reset_link_invalid");
    case "INVALID_EMAIL":
    case "PASSWORD_TOO_SHORT":
    case "PASSWORD_TOO_LONG":
      return new AppError("VALIDATION");
    default:
      return new AppError("INTERNAL");
  }
}

// Turns the `error` that better-auth puts in the URL of the sign-in page,
// when it sends the user back from Google, into the AppError it shows. The
// rest (the user cancelled at Google, an expired state) is worth one more
// try.
export function socialSignInAppError(code: string): AppError {
  switch (code) {
    case "signup_disabled":
      return new AppError("auth_error_sign_up_closed");
    // An account has the address but never verified it: better-auth links
    // Google only to a verified one.
    case "unable_to_link_account":
      return new AppError("auth_error_google_not_linked");
    default:
      return new AppError("auth_error_google_failed");
  }
}

// What the sign-in page says when Google sent the user back with `?error=`.
export function googleSignInErrorMessage(code: string): string {
  return errorMessage(socialSignInAppError(code));
}
