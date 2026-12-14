# Code

## Never destructure into existing variables

Destructure only in a declaration (`const { status } = response`). When a
value must come out of a `try` or a branch, restructure so the variable is
not reassigned: call a function with it, or return it.

Why: `({ status } = response)` needs parentheses that read like a typo, and
the `let` it fills can be read before it is set.

```ts
try {
  const result = await next();
  logRequest(result.response.status);
  return result;
} catch (error) {
  logRequest(500);
  throw error;
}
```

Check: `tooling/biome/no-destructuring-assignment.grit`.

## A type is `type`, never `interface`

Declare an object type with `type`. The one `interface` is one that extends
a library's interface by declaration merging (the router's `Register`), with
a `biome-ignore` saying so.

Why: one form to read; an `interface` merges silently with another of the
same name, which only a library's extension point wants.

```ts
type VersionSource = { file: string; pattern: RegExp };
```

Check: `useConsistentTypeDefinitions` (`style: "type"`) in `biome.jsonc`.

## A file reads top-down: what it exports first

A file opens on what it exists for, its exports, and keeps below them what
serves them: schemas, constants, private types and helpers. Two exceptions
stay above: a component's `<Component>Props` type, right above the
component, and a `const` read while the module loads (a route's
`validateSearch` schema, the logger's redact paths), right above the first
statement that reads it.

Why: the reader meets the component or the function they came for, not its
plumbing. A `const` read at load time below its reader throws "Cannot access
before initialization".

```tsx
// ❌ src/components/sign-in-form.tsx
const signInSchema = v.object({ … });

export function SignInForm({ redirect }: SignInFormProps) { … }

// ✅
export function SignInForm({ redirect }: SignInFormProps) { … }

const signInSchema = v.object({ … });
```

No tool checks the order; `tsc` catches a `const` read at load time only when
the module reads it directly, so run the tests after moving one.

## Code carries no comments

Code says what it does through its names, its types and its tests. Why it
does it, when no name can say it, goes in `docs/conventions/`: in the zone's
doc, as a rule with its Why, or under its "Decisions held by the code". A
comment is allowed only for:

- a directive a tool reads: `biome-ignore` (with its reason), `@ts-…`,
  `@__PURE__`;
- a note on the line of a regex or a number other than 0 and 1, which no
  name can explain (`5 * 60`, a status code, a pattern).

Why: a comment is not checked by anything, so it goes stale the day the code
changes and keeps saying what is no longer true. A comment also lets a hack
pass as explained: a workaround is an issue to fix, not a note to keep.

```ts
// ❌
// The published posts, newest first.
export function listPublishedPosts(executor: Db | Tx) { … }

// ✅ the name says it
export function listPublishedPosts(executor: Db | Tx) { … }

// ✅ a magic value
// The session is read from a signed cookie for 5 minutes before the
// database is asked again: a revoked session lives that long at most.
cookieCache: { enabled: true, maxAge: 5 * 60 },
```

Check: `scripts/checks/comments.ts`, run by `make lint`, a ratchet. No file
may hold more comments than `scripts/checks/comments-baseline.json` allows
(none, today), and a file with fewer fails until the baseline is lowered:
`node scripts/checks/comments.ts --update` in the app container. `--list`
prints every comment it counts. `src/ui/` (shadcn) and generated files are
out of its reach. To sweep comments again, run `/delete-comment`.

## Decisions held by the code

What the code does that its names cannot say, by file.

- `scripts/checks/messages.ts`: every message key is flat snake_case with
  a prefix (`auth_sign_in_title`), and every locale has exactly the keys of
  the base locale. Run by `make lint`.
- `scripts/checks/versions.ts`: versions declared in two places agree: the
  Node of the Dockerfile image and of `netlify.toml`, and the Playwright
  image of `docker-compose.yml` and `@playwright/test`. Run by `make lint`.
