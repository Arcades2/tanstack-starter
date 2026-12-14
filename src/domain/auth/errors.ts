import { AppError } from "@/lib/app-error";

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
    case "INVALID_EMAIL":
    case "PASSWORD_TOO_SHORT":
    case "PASSWORD_TOO_LONG":
      return new AppError("VALIDATION");
    default:
      return new AppError("INTERNAL");
  }
}
