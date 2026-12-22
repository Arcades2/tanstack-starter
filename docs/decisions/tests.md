# Tests decisions

Why the code does what its names cannot say, by file.

- `e2e/accounts.ts`: a test that needs someone signed in writes a user,
  unique to the test, with a verified address and a password, straight to
  the e2e database, and skips the sign-up journey, which `auth.spec.ts`
  covers. Each test sends a random Netlify client IP header, so it gets its
  own rate limit buckets.
- `e2e/database.ts`, `e2e/global-setup.ts`: the e2e database lives on the
  compose Postgres, next to the dev one, which the e2e build never touches.
  It is recreated with the migrations production runs, once per run. Tests
  never reset it: each one creates its own data with unique values and looks
  only at it.
- `e2e/theme.spec.ts`: without the app's bundles, only the inline script in
  `<head>` can set the theme: what those pages show is the first paint.
- `src/test/global-setup.ts`, `src/test/test-databases.ts`: the integration
  databases live on the compose Postgres: a template migrated with the SQL
  migrations production runs (never `push`), cloned once per worker.
  Cloning is a file copy, far faster than migrating each worker's database.
- `src/test/lib/format.test.ts`: dates are at noon UTC, the same calendar day in
  every time zone the tests may run in.
