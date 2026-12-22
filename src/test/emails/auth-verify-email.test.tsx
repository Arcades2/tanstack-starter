import { describe, expect, test } from "vitest";
import { renderAuthVerifyEmail } from "@/emails/auth-verify-email";

describe("renderAuthVerifyEmail", () => {
  test("renders the link in the locale it receives", async () => {
    const url = "https://example.test/api/auth/verify-email?token=t";

    const email = await renderAuthVerifyEmail({ url, locale: "fr" });

    expect(email.template).toBe("auth-verify-email");
    expect(email.subject).toBe("Vérifiez votre adresse email");
    expect(email.html).toContain('lang="fr"');
    expect(email.html).toContain(`href="${url}"`);
    expect(email.text).toContain(url);
  });
});
