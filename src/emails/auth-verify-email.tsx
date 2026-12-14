import { Button, Text } from "react-email";
import { m } from "@/paraglide/messages";
import type { Locale } from "@/paraglide/runtime";
import { EmailLayout, emailButton, emailMuted } from "./email-layout";
import { renderEmail } from "./render-email";

// Sent on sign-up, and again on a sign-in before the address is verified.
export function renderAuthVerifyEmail({
  url,
  locale,
}: {
  url: string;
  locale: Locale;
}) {
  return renderEmail({
    template: "auth-verify-email",
    subject: m.auth_verify_email_subject({}, { locale }),
    body: (
      <EmailLayout
        locale={locale}
        preview={m.auth_verify_email_preview({}, { locale })}
      >
        <Text>{m.auth_verify_email_intro({}, { locale })}</Text>
        <Button href={url} style={emailButton}>
          {m.auth_verify_email_button({}, { locale })}
        </Button>
        <Text style={emailMuted}>
          {m.auth_verify_email_ignore({}, { locale })}
        </Text>
      </EmailLayout>
    ),
  });
}
