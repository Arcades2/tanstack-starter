import { describe, expect, test } from "vitest";
import { renderAuthResetPassword } from "@/emails/auth-reset-password";

describe("renderAuthResetPassword", () => {
  test("renders the link in the locale it receives", async () => {
    const url =
      "https://example.test/api/auth/reset-password/t?callbackURL=%2Freset-password";

    const email = await renderAuthResetPassword({ url, locale: "fr" });

    expect(email.template).toBe("auth-reset-password");
    expect(email.subject).toBe("Réinitialisez votre mot de passe");
    expect(email.html).toContain('lang="fr"');
    expect(email.html).toContain("callbackURL=%2Freset-password");
    expect(email.text).toContain(url);
  });
});
