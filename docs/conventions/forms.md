# Forms

## A form is TanStack Form on the schema of its feature

The Valibot schema lives in `domain/<feature>/` (`domain/auth/schemas.ts`)
and is the form's only validator, as `onDynamic` with `revalidateLogic()`:
checked on submit, then on every change. On submit, `v.parse` the value
(trims and transforms apply) and hand it to the mutation of the feature's
`api.ts`. Render each input with `FormTextField`
(`src/components/form-text-field.tsx`), which shows the field's errors.

Why: one schema checks the form and, on the server, the same rules. Never
validate on blur: an error appearing on blur moves the submit button away
from the click that blurred the field.

```tsx
const form = useForm({
  defaultValues: { email: "", password: "" },
  validationLogic: revalidateLogic(),
  validators: { onDynamic: signInSchema },
  onSubmit: ({ value }) => {
    signIn.mutate(v.parse(signInSchema, value), {
      onSuccess: () => navigate({ to: signedInHome }),
    });
  },
});
```

## The form shows its own validation; the server's refusals are toasts

The form shows the errors of its schema on the fields. What the server
refuses reaches the `MutationCache` toast (`docs/conventions/errors.md`): a
wrong password, a rate limit. The spec plans one exception, a server
`VALIDATION` with its issues put back on the fields; `AppError` carries no
issues yet, so the first server function that needs it adds them. Put
`noValidate` on the `<form>`: the schema's messages replace the browser's.

Why: the schema already rejects what the server would call invalid, so the
fields rarely need the server; the browser's bubbles are in its own
language and look different on every browser.
