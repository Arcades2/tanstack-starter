# Emails

## A template renders itself, in the locale it receives

A template is a file of `src/emails/`, flat, named after its Feature
(`auth-verify-email.tsx`). It exports a `render…` function that takes
its data and a `locale`, wraps its body in `EmailLayout` and returns
`renderEmail(...)`: the template name, the subject, the HTML and the plain
text. Every text comes from a message called with `{ locale }`.

Why: we render HTML and text ourselves, never through Resend's `react` prop,
so Mailpit shows exactly what production sends. An email often leaves after
the response, where `getLocale()` no longer knows the request
(`docs/conventions/i18n.md`).

```tsx
// src/emails/auth-verify-email.tsx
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
        <Button href={url}>{m.auth_verify_email_button({}, { locale })}</Button>
      </EmailLayout>
    ),
  });
}
```

Components come from `react-email`, styles are inline objects: mail clients
ignore the app's stylesheet, so no Tailwind and no `ui/` component. Check:
`emails/` may import `lib/` only (`noRestrictedImports` in `biome.jsonc`).

## Send through `sendEmail`, after the commit

Address the rendered email and hand it to `sendEmail`
(`@/platform/mailer.server`). It logs `emails.sent` with the template and the
user id, or `emails.send_failed` with the error, and never rejects: that line
is the only report of a failure. Never call a mailer adapter directly. In a
mutation, send from `afterCommit`; elsewhere, through `runInBackground`.

Why: the log never holds the address, an email never leaves for a write that
rolled back, and a slow send never delays the response.

```ts
const locale = getLocale();
afterCommit(async () => {
  const email = await renderAuthVerifyEmail({ url, locale });
  await sendEmail({ ...email, to: user.email, userId: user.id });
});
```

## Locally, every email lands in Mailpit

`make dev` starts Mailpit: open http://localhost:8025 to read what the app
sent. A test that needs a real delivery reads it back through Mailpit's API
with `findEmail(to)` from `@/test/mailpit`, sending to `uniqueAddress()` so
parallel tests never read each other's emails. Other tests inject
`createFakeMailer()` from `@/test/fake-mailer`.

Why: the SMTP adapter sends the same bytes as Resend does in production, so
what Mailpit shows is what a user receives.

```ts
const to = uniqueAddress();
await mailer.send({ to, subject, html, text });
expect(await findEmail(to)).toMatchObject({ Subject: subject });
```

## Decisions held by the code

What the code does that its names cannot say, by file.

- `src/emails/render-email.ts`: we render HTML and text ourselves, never
  through Resend's `react` prop, so Mailpit shows exactly what production
  sends.
- `src/emails/auth-reset-password.tsx`: the link leads to the reset password
  page, for one hour.
- `src/platform/mailer.server.ts`: a message carries `template` and
  `userId` for the log; the address never goes to the log. The type mirrors
  `RenderedEmail`, which `platform/` cannot import from `emails/`.
