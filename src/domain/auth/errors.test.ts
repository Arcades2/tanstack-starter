import { describe, expect, test } from "vitest";
import { AppError } from "@/lib/app-error";
import { authAppError } from "./errors";

describe("authAppError", () => {
  test.each([
    [401, "INVALID_EMAIL_OR_PASSWORD", "auth_error_invalid_credentials"],
    [403, "EMAIL_NOT_VERIFIED", "auth_error_email_not_verified"],
    [400, "EMAIL_PASSWORD_SIGN_UP_DISABLED", "auth_error_sign_up_closed"],
    [400, "INVALID_PASSWORD", "auth_error_wrong_current_password"],
    [401, "UNAUTHORIZED", "UNAUTHENTICATED"],
    [400, "INVALID_EMAIL", "VALIDATION"],
    [400, "PASSWORD_TOO_SHORT", "VALIDATION"],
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

  test("maps anything else to INTERNAL", () => {
    expect(
      authAppError({ status: 500, code: "FAILED_TO_CREATE_USER" }).code,
    ).toBe("INTERNAL");
  });
});
