import * as v from "valibot";
import { m } from "@/paraglide/messages";

// The forms' schemas, also the rules better-auth enforces on the server.
export const passwordMinLength = 8;

const email = v.pipe(
  v.string(),
  v.trim(),
  v.email(() => m.auth_email_invalid()),
);

export const signUpSchema = v.object({
  name: v.pipe(
    v.string(),
    v.trim(),
    v.nonEmpty(() => m.auth_name_required()),
  ),
  email,
  password: v.pipe(
    v.string(),
    v.minLength(passwordMinLength, () =>
      m.auth_password_too_short({ min: passwordMinLength }),
    ),
  ),
});

export const signInSchema = v.object({
  email,
  password: v.pipe(
    v.string(),
    v.nonEmpty(() => m.auth_password_required()),
  ),
});

// The page to return to after signing in: a path of this app only, never
// another site ("//evil.test", "/\evil.test"). Anything else is dropped.
export const signInSearchSchema = v.object({
  redirect: v.fallback(
    v.optional(v.pipe(v.string(), v.regex(/^\/(?![/\\])/))),
    undefined,
  ),
});
