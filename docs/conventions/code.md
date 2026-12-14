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

// The form's own schema: its output is what authMutations.signIn() takes.
const signInSchema = v.object({ … });
```

No tool checks the order; `tsc` catches a `const` read at load time only when
the module reads it directly, so run the tests after moving one.
