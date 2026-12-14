import { render } from "@react-email/render";
import type { ReactElement } from "react";

// What a template returns: ready for `sendEmail` once addressed. We render
// HTML and text ourselves, never through Resend's `react` prop, so Mailpit
// shows exactly what production sends.
export type RenderedEmail = {
  template: string;
  subject: string;
  html: string;
  text: string;
};

export async function renderEmail({
  template,
  subject,
  body,
}: {
  // The template's file name, kept by the log: "auth-verify-email".
  template: string;
  subject: string;
  body: ReactElement;
}): Promise<RenderedEmail> {
  const [html, text] = await Promise.all([
    render(body),
    render(body, { plainText: true }),
  ]);
  return { template, subject, html, text };
}
