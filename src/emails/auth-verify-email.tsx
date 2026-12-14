import { Button, Text } from "react-email";
import { m } from "@/paraglide/messages";
import type { Locale } from "@/paraglide/runtime";
import { EmailLayout } from "./email-layout";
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
        <Button href={url} style={button}>
          {m.auth_verify_email_button({}, { locale })}
        </Button>
        <Text style={muted}>{m.auth_verify_email_ignore({}, { locale })}</Text>
      </EmailLayout>
    ),
  });
}

const button = {
  backgroundColor: "#171717",
  borderRadius: "6px",
  color: "#ffffff",
  fontSize: "14px",
  padding: "10px 16px",
};

const muted = {
  color: "#71717a",
  fontSize: "13px",
};
