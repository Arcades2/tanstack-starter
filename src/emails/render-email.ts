import { render } from "@react-email/render";
import type { ReactElement } from "react";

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
