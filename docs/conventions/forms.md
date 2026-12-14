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

The form shows the errors of its schema on the fields. Every refusal from
the server reaches the `MutationCache` toast (`docs/conventions/errors.md`):
a wrong password, a rate limit, a business code, and `VALIDATION` too. Put
`noValidate` on the `<form>`: the schema's messages replace the browser's.

Why: the form validates with the same schema before sending, so a server
`VALIDATION` only comes from a client that bypassed it; putting it back on
the fields is not worth an `issues` channel in `AppError`. The browser's
bubbles are in its own language and look different on every browser.
