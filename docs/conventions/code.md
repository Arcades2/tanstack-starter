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
