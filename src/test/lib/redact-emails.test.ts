import { describe, expect, test } from "vitest";
import { redactEmails } from "@/lib/redact-emails";

describe("redactEmails", () => {
  test("blanks every email address in a library's message", () => {
    expect(
      redactEmails(
        "Sign-up attempt for existing email: ada.l+test@example.com, then bob@sub.example.org",
      ),
    ).toBe("Sign-up attempt for existing email: [redacted], then [redacted]");
  });

  test("leaves a message without an address as it is", () => {
    expect(redactEmails("Failed to create user")).toBe("Failed to create user");
  });
});
