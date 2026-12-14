import type { ReactNode } from "react";
import { Body, Container, Head, Html, Preview, Text } from "react-email";
import { siteConfig } from "@/lib/site-config";
import type { Locale } from "@/paraglide/runtime";

// The frame of every email: the locale's lang, the preview line inboxes show
// next to the subject, and the site name below the content. Styles are
// inline: mail clients ignore the app's stylesheet and Tailwind.
export function EmailLayout({
  locale,
  preview,
  children,
}: {
  locale: Locale;
  preview: string;
  children: ReactNode;
}) {
  return (
    <Html lang={locale}>
      <Head />
      <Preview>{preview}</Preview>
      <Body style={body}>
        <Container style={container}>
          {children}
          <Text style={footer}>{siteConfig.name}</Text>
        </Container>
      </Body>
    </Html>
  );
}

const body = {
  backgroundColor: "#f4f4f5",
  fontFamily:
    "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
};

const container = {
  backgroundColor: "#ffffff",
  margin: "32px auto",
  maxWidth: "480px",
  padding: "32px",
  borderRadius: "8px",
};

const footer = {
  color: "#71717a",
  fontSize: "12px",
  marginTop: "32px",
};

// The call to action of a template, and its small print.
export const emailButton = {
  backgroundColor: "#171717",
  borderRadius: "6px",
  color: "#ffffff",
  fontSize: "14px",
  padding: "10px 16px",
};

export const emailMuted = {
  color: "#71717a",
  fontSize: "13px",
};
