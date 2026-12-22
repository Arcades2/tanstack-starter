import { Link, Text } from "react-email";
import { describe, expect, test } from "vitest";
import { EmailLayout } from "@/emails/email-layout";
import { renderEmail } from "@/emails/render-email";

describe("renderEmail", () => {
  test("renders a template to HTML in its locale and to plain text", async () => {
    const email = await renderEmail({
      template: "auth-verify-email",
      subject: "Vérifiez votre adresse",
      body: (
        <EmailLayout locale="fr" preview="Un clic pour vérifier">
          <Text>Bienvenue !</Text>
          <Link href="https://example.test/verify">Vérifier</Link>
        </EmailLayout>
      ),
    });

    expect(email.template).toBe("auth-verify-email");
    expect(email.subject).toBe("Vérifiez votre adresse");
    expect(email.html).toMatch(/^<!DOCTYPE html/);
    expect(email.html).toContain('lang="fr"');
    expect(email.html).toContain("Bienvenue !");
    expect(email.text).toContain("Bienvenue !");
    expect(email.text).toContain("https://example.test/verify");
    expect(email.text).not.toMatch(/<[a-z]/i);
  });
});
