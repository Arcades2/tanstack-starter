import { AppError, errorMessage } from "@/lib/app-error";

export type AuthClientError = { status: number; code?: string | undefined };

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
    case "INVALID_PASSWORD":
      return new AppError("auth_error_wrong_current_password");
    case "USER_NOT_FOUND":
      return new AppError("NOT_FOUND");
    case "INVALID_TOKEN":
      return new AppError("auth_error_reset_link_invalid");
    case "INVALID_EMAIL":
    case "PASSWORD_TOO_SHORT":
    case "PASSWORD_TOO_LONG":
      return new AppError("VALIDATION");
    default:
      return refusalByStatus(error.status);
  }
}

export function socialSignInAppError(code: string): AppError {
  switch (code) {
    case "signup_disabled":
      return new AppError("auth_error_sign_up_closed");
    case "unable_to_link_account":
      return new AppError("auth_error_google_not_linked");
    default:
      return new AppError("auth_error_google_failed");
  }
}

export function googleSignInErrorMessage(code: string): string {
  return errorMessage(socialSignInAppError(code));
}

function refusalByStatus(status: number): AppError {
  switch (status) {
    case 401: // Unauthorized
      return new AppError("UNAUTHENTICATED");
    case 403: // Forbidden
      return new AppError("FORBIDDEN");
    default:
      return new AppError("INTERNAL");
  }
}
