import { describe, expect, test } from "vitest";
import { authAppError, socialSignInAppError } from "@/domain/auth/errors";
import { AppError } from "@/lib/app-error";

describe("authAppError", () => {
  test.each([
    [401, "INVALID_EMAIL_OR_PASSWORD", "auth_error_invalid_credentials"],
    [403, "EMAIL_NOT_VERIFIED", "auth_error_email_not_verified"],
    [400, "EMAIL_PASSWORD_SIGN_UP_DISABLED", "auth_error_sign_up_closed"],
    [400, "INVALID_PASSWORD", "auth_error_wrong_current_password"],
    [401, "UNAUTHORIZED", "UNAUTHENTICATED"],
    [400, "INVALID_EMAIL", "VALIDATION"],
    [400, "PASSWORD_TOO_SHORT", "VALIDATION"],
    [400, "INVALID_TOKEN", "auth_error_reset_link_invalid"],
    [403, "YOU_CANNOT_IMPERSONATE_ADMINS", "FORBIDDEN"],
    [403, "BANNED_USER", "FORBIDDEN"],
    [404, "USER_NOT_FOUND", "NOT_FOUND"],
  ])("maps a %i %s to %s", (status, code, expected) => {
    const error = authAppError({ status, code });

    expect(error).toBeInstanceOf(AppError);
    expect(error.code).toBe(expected);
  });

  test("maps the rate limit, which has no code, to too many attempts", () => {
    expect(authAppError({ status: 429 }).code).toBe(
      "auth_error_too_many_attempts",
    );
  });

  test("maps a 401 without a code to UNAUTHENTICATED", () => {
    expect(authAppError({ status: 401 }).code).toBe("UNAUTHENTICATED");
  });

  test("maps anything else to INTERNAL", () => {
    expect(
      authAppError({ status: 500, code: "FAILED_TO_CREATE_USER" }).code,
    ).toBe("INTERNAL");
  });
});

describe("socialSignInAppError", () => {
  test("maps a closed sign-up to sign-up closed", () => {
    expect(socialSignInAppError("signup_disabled").code).toBe(
      "auth_error_sign_up_closed",
    );
  });

  test("maps an unverified account with the address to not linked", () => {
    expect(socialSignInAppError("unable_to_link_account").code).toBe(
      "auth_error_google_not_linked",
    );
  });

  test.each(["access_denied", "state_not_found"])(
    "maps %s to Google failed",
    (code) => {
      expect(socialSignInAppError(code).code).toBe("auth_error_google_failed");
    },
  );
});
