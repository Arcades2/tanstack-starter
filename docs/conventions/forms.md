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
  title: v.pipe(
    v.string(),
    v.trim(),
    v.nonEmpty(() => m.posts_title_required()),
    …
  ),
  …
});

// src/domain/posts/schemas.ts
export const postContentSchema = v.pipe(
  v.object(postContentEntries()),
  v.brand("PostContent"),
);

function postContentEntries() {
  return {
    title: v.pipe(v.string(), v.nonEmpty(), v.maxLength(postTitleMaxLength)),
    …
  };
}

// src/domain/posts/server-fns.ts
export const draftPostFn = createServerFn({ method: "POST" })
  …
  .validator(validate(postContentSchema))
  …
```

## A form is `useAppForm`, validated on submit then on change

A form is built with `useAppForm` (`@/components/app-form`), never
TanStack Form's `useForm`. The form's schema is its only validator, as
`onDynamic` with `revalidateLogic()`: checked on submit, then on every
change. On submit, `v.parse` the value (TanStack Form validates without
transforming) and `await` the mutation's `mutateAsync` with the output, then
what follows success. Render the form in `form.AppForm` and `form.Form`,
each input as a field component of `form.AppField` (`field.TextField`,
`field.TextareaField`), and the button as `form.SubmitButton`.

Why: never validate on blur: an error appearing on blur moves the submit
button away from the click that blurred the field. Awaiting the mutation
keeps `form.SubmitButton` disabled until the server answers; `form.Form`
sets `noValidate` and ignores the `AppError` a refused mutation throws,
already shown as a toast. A field component holds its label, its control and
its errors once for every form.

Check: `noRestrictedImports` refuses `useForm` in `components/` and
`routes/` (`biome.jsonc`).

```tsx
const form = useAppForm({
  defaultValues: { email: "", password: "" },
  validationLogic: revalidateLogic(),
  validators: { onDynamic: signInSchema },
  onSubmit: async ({ value }) => {
    await signIn.mutateAsync(v.parse(signInSchema, value));
    await navigate({ to: signedInHome });
  },
});
return (
  <form.AppForm>
    <form.Form>
      <form.AppField name="email">
        {(field) => <field.TextField label={m.auth_email_label()} type="email" />}
      </form.AppField>
      <form.SubmitButton>{m.auth_sign_in_submit()}</form.SubmitButton>
    </form.Form>
  </form.AppForm>
);
```

## A new kind of input is a field component of `app-form`

A control the forms do not have yet (a select, a checkbox) is a component of
`src/components/app-form/` that reads its field with `useFieldContext`,
registered in `fieldComponents` of `use-app-form.ts`. A form never binds a
control to a field by hand.

Why: every field shows its label and errors the same way, and the next form
that needs the control finds it there.

```tsx
// src/components/app-form/use-app-form.ts
fieldComponents: { TextField, TextareaField },
```

## Two forms on one page never share a field name

Name a field after what it holds in its form (`closingComment`), not after the
column it ends in (`body`), when both forms can be on the same page.

Why: a field's name is its input's `id`, so with a shared name a label
points at the other form's input.

```tsx
// src/components/post-close-button.tsx, beside CommentForm and its `body`
<form.AppField name="closingComment">
```

Check: none, held by review.

## The form shows its own validation; the server's refusals are toasts

The form shows the errors of its schema on the fields. Every refusal from
the server reaches the `MutationCache` toast (`docs/conventions/errors.md`):
a wrong password, a rate limit, a business code, and `VALIDATION` too.
`form.Form` sets `noValidate`: the schema's messages replace the browser's.

Why: the form validates before sending what the server function expects,
so a server `VALIDATION` only comes from a client that bypassed it; putting it back on
the fields is not worth an `issues` channel in `AppError`. The browser's
bubbles are in its own language and look different on every browser.

```ts
// src/components/comment-form.tsx: shown on the field
v.nonEmpty(() => m.comments_body_required()),
// src/domain/comments/operations/refuse-spam.server.ts: shown in a toast
throw new AppError("comments_error_spam");
```

## A form that keeps the user on its page confirms in a toast

When the mutation succeeds and the page stays, say so with
`toast.success(m.<feature>_<what>())` after `await mutateAsync(…)`,
and empty with `formApi.reset` the fields that must not stay filled
(passwords). A form that navigates away on success says nothing, unless
the page it lands on does not show the result: the reset password form
toasts, then opens the sign-in page. A form that must not be sent twice
replaces itself with its confirmation instead: the forgot password form.

Why: the button gives no other sign that the save worked, and a password
left in a field can be submitted again by mistake.

```tsx
onSubmit: async ({ value, formApi }) => {
  await changePassword.mutateAsync(v.parse(passwordChangeSchema, value));
  formApi.reset(emptyPasswords);
  toast.success(m.auth_password_changed());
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
```
