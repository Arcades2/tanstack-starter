# Emails decisions

Why the code does what its names cannot say, by file.

- `src/emails/render-email.ts`: we render HTML and text ourselves, never
  through Resend's `react` prop, so Mailpit shows exactly what production
  sends.
- `src/emails/auth-reset-password.tsx`: the link leads to the reset password
  page, for one hour.
- `src/platform/mailer.server.ts`: a message carries `template` and
  `userId` for the log; the address never goes to the log. The type mirrors
  `RenderedEmail`, which `platform/` cannot import from `emails/`.
