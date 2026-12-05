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
