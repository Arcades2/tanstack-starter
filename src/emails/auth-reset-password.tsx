import { Button, Text } from "react-email";
import { m } from "@/paraglide/messages";
import type { Locale } from "@/paraglide/runtime";
import { EmailLayout, emailButton, emailMuted } from "./email-layout";
import { renderEmail } from "./render-email";

// Sent from the forgot password page: the link leads to the reset password
// page, for one hour.
export function renderAuthResetPassword({
  url,
  locale,
}: {
  url: string;
  locale: Locale;
}) {
  return renderEmail({
    template: "auth-reset-password",
    subject: m.auth_reset_password_email_subject({}, { locale }),
    body: (
      <EmailLayout
        locale={locale}
        preview={m.auth_reset_password_email_preview({}, { locale })}
      >
        <Text>{m.auth_reset_password_email_intro({}, { locale })}</Text>
        <Button href={url} style={emailButton}>
          {m.auth_reset_password_email_button({}, { locale })}
        </Button>
        <Text style={emailMuted}>
          {m.auth_reset_password_email_ignore({}, { locale })}
        </Text>
      </EmailLayout>
    ),
  });
}
