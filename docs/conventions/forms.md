# Forms

## A form owns its schema; the server function owns another

The form's Valibot schema lives in the form's component, next to its fields.
Its input is what the fields hold (strings), its output what the mutation of
the feature's `<feature>Mutations` entry takes. The server function validates that output with
its own schema, in `.validator()`. Never share one schema between the two.

Why: the output of the form's schema is the input of the server function's.
A number field holds `"42"`; the form's schema turns it into `42`, and the
server function receives `42`. One schema cannot describe both sides once a
field is transformed. A rule both sides need (a minimum length) is a
constant of `domain/<feature>/` that both schemas use; a column's length
comes from its table's file (`docs/conventions/platform.md`).

```tsx
// src/components/post-editor/post-form.tsx
const postFormSchema = v.object({
  title: v.pipe(v.string(), v.trim(), v.nonEmpty()),
  readingMinutes: v.pipe(v.string(), v.toNumber(), v.integer()),
});

// src/domain/posts/schemas.ts
export const publishPostSchema = v.object({
  title: v.pipe(v.string(), v.nonEmpty()),
  readingMinutes: v.pipe(v.number(), v.integer()),
});

// src/domain/posts/server-fns.ts
export const publishPostFn = createServerFn({ method: "POST" })
  .validator(validate(publishPostSchema))
  …
```

## A form is TanStack Form, validated on submit then on change

The form's schema is its only validator, as `onDynamic` with
`revalidateLogic()`: checked on submit, then on every change. On submit,
`v.parse` the value (TanStack Form validates without transforming) and hand
the output to the mutation. Render each input with `FormTextField`
(`src/components/form-text-field.tsx`), which shows the field's errors.

Why: never validate on blur: an error appearing on blur moves the submit
button away from the click that blurred the field.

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

Why: the form validates before sending what the server function expects,
so a server `VALIDATION` only comes from a client that bypassed it; putting it back on
the fields is not worth an `issues` channel in `AppError`. The browser's
bubbles are in its own language and look different on every browser.

## A form that keeps the user on its page confirms in a toast

When the mutation succeeds and the page stays, say so with
`toast.success(m.<feature>_<what>())` in the `onSuccess` of `mutate`,
and empty with `formApi.reset` the fields that must not stay filled
(passwords). A form that navigates away on success says nothing, unless
the page it lands on does not show the result: the reset password form
toasts, then opens the sign-in page. A form that must not be sent twice
replaces itself with its confirmation instead: the forgot password form.

Why: the button gives no other sign that the save worked, and a password
left in a field can be submitted again by mistake.

```tsx
onSubmit: ({ value, formApi }) => {
  changePassword.mutate(v.parse(passwordChangeSchema, value), {
    onSuccess: () => {
      formApi.reset(emptyPasswords);
      toast.success(m.auth_password_changed());
    },
  });
},
```

## A form that creates and edits is one form, two Smart components

The form (fields, schema, submit button) is one component that takes its
initial values and an `onSubmit`. Each use is a Smart component of the same
folder that owns its mutation and what follows it: the draft editor opens
the list it lands on, the editor of an existing post reads the post with
`useSuspenseQuery` and stays with a toast. The folder's `index.ts` exports only the
Smart components.

Why: the fields and their rules are written once, and the editor of an
existing post reads its data like any component that shows server data.

```
src/components/post-editor/index.ts            PostDraftEditor, PostEditor
src/components/post-editor/post-editor.tsx     the two Smart components
src/components/post-editor/post-form.tsx       fields and schema
src/components/post-editor/post-body-field.tsx
```

A field other than a single-line input is a component of the form's folder,
like `FormTextField`: a label, the control and its errors.
