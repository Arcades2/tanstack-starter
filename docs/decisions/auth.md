# Auth decisions

Why the code does what its names cannot say, by file.

### `src/domain/auth/client.ts`

- The browser's better-auth client is on the app's own origin; only
  `mutations.ts` imports it, and pages use `authMutations`.
- It runs without its default fetch plugins: their redirect plugin reloads
  the page on `window.location` whenever an answer says `redirect: true`,
  which an email sign-in does as soon as it carries a `callbackURL`. The
  router then navigates and the reload lands on top, losing `?redirect=`.
  Pages navigate with the router; `mutations.ts` leaves the page itself only
  where it must (Google, impersonation).

### `src/domain/auth/mutations.ts`

- A mutation through the better-auth client takes the output of its form's
  schema, already trimmed; better-auth validates it again on the server, with
  its own rules.
- `signIn`'s `callbackURL` is where the link of the new verification email
  leads, when the address is not verified yet.
- `signInWithGoogle` leaves for Google, then comes back signed in to
  `callbackURL`, or to the sign-in page with `?error=`
  (`googleSignInErrorMessage`), still set to return to `callbackURL`.
  better-auth answers with Google's URL and the client has no redirect
  plugin, so the mutation leaves the app itself.
- `impersonate` and `stopImpersonating` load the next page as a new document:
  the query cache and the router's loader data belong to the previous user,
  and none of it may show under the next one.
- `changePassword` signs out every other device, so whoever knew the old
  password is out; this device gets a new session.
- The reset password email leads to `/reset-password` through better-auth,
  which adds `?token=` to a valid link only. A link unknown, used or expired
  comes without one (better-auth adds `error=INVALID_TOKEN`, which the page
  does not use).
- `getSessionFn` is not a guard: a server function that needs a user lists
  `authMiddleware`.

### `src/domain/auth/errors.ts`

- A refusal of better-auth becomes the `AppError` the UI shows, as a toast
  of the `MutationCache`. The forms check what better-auth would reject as
  invalid, so `VALIDATION` means they disagree with it.
- A 401 with no code of its own means the session ended (revoked from another
  device, expired): sign in again, then come back. better-auth does not always
  send a code with it, so the status decides, as it does for a 403.
- Google sends the user back to the sign-in page with `?error=`.
  `unable_to_link_account` means an account has the address but never
  verified it: better-auth links Google only to a verified one. Any other
  code (cancelled at Google, an expired state) is worth one more try.

### `src/domain/auth/instance.server.ts`

- A closed sign-up (`AUTH_SIGN_UP=false`) closes it to Google too: only an
  existing account, found by its address, signs in.
- `baseURL` is where the links of auth emails point. Locally there is no
  `SITE_URL`: the dev server (3000) and the e2e build (4173) both answer on
  localhost, and a call outside any request (the dev seed) falls back to the
  dev server.
- A password reset signs the user out everywhere, like a change from the
  profile; the session cookie cache keeps their devices signed in for up to
  5 minutes.
- The email callbacks are called while the request runs, then left to
  `runInBackground`: the locale is read before the first `await`. Asking for
  a reset tells nobody whether the address has an account: better-auth
  answers the same either way. Signing in before verifying sends a fresh
  link.
- An account created through Google takes the address as verified, as
  Google reports it: no verification email. Google is linked to an existing
  account with the same address only once that account verified it
  (`requireLocalEmailVerified`), so nobody can sign up with someone's address
  and wait for them to arrive through Google.
- `hooks.before` refuses an impersonating admin what would take the account
  from its user. `/change-email` and `/delete-user` are off in the Starter,
  and listed for the Derived app that turns them on.
- `hooks.after` logs who starts and stops impersonating whom. `session` is
  the session the request came with, `newSession` the one it leaves with.
  Signing out ends an impersonation too: `/sign-out` does not read the
  session, so `hooks.before` reads it while it still exists. An impersonation
  that expires logs no stop: nothing runs at that moment.
- `databaseHooks` purges the CDN cache after a user is updated or deleted:
  better-auth writes outside `runInTransaction`, and a cached page may show the
  user's name.
- `createAuth` exists for its test, which gives it a transaction and a fake
  purge; the app uses `auth`.
- An impersonation lasts one hour (better-auth's default) and is never
  extended. Then the admin signs in again.
- The rate limit is stored in the database, so every function instance
  counts the same attempts. It counts by Netlify's client address header;
  locally there is none, and every request shares one bucket.
- `tanstackStartCookies` comes last among the plugins: it sets the cookies
  of server-side calls (`auth.api`) on the response.

### Pages

- `src/components/forgot-password-form.tsx`: the form says the email is
  sent in place of the form, without telling whether the address has an
  account.
- `src/routes/_protected/profile.tsx`: an impersonating admin sees neither
  the password nor the sessions, which the server refuses them.
- `src/components/user-role-select.tsx`: changing a user's role from the
  administration signs them out everywhere.
- `src/routes/_public/_auth/sign-in.tsx`: the sign-in page returns only to a path of this app, never another site
  (`//evil.test`, `/\evil.test`); anything else is dropped.
