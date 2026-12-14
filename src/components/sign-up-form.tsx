import { revalidateLogic, useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import * as v from "valibot";
import { passwordMinLength } from "@/domain/auth/constants";
import { authMutations } from "@/domain/auth/mutations";
import { m } from "@/paraglide/messages";
import { Button } from "@/ui/button";
import { FieldGroup } from "@/ui/field";
import { FormTextField } from "./form-text-field";

// The form's own schema: its input is what the fields hold, its output what
// authMutations.signUp() takes.
const signUpSchema = v.object({
  name: v.pipe(
    v.string(),
    v.trim(),
    v.nonEmpty(() => m.auth_name_required()),
  ),
  email: v.pipe(
    v.string(),
    v.trim(),
    v.email(() => m.auth_email_invalid()),
  ),
  password: v.pipe(
    v.string(),
    v.minLength(passwordMinLength, () =>
      m.auth_password_too_short({ min: passwordMinLength }),
    ),
  ),
});

export function SignUpForm() {
  const navigate = useNavigate();
  const signUp = useMutation(authMutations.signUp());
  const form = useForm({
    defaultValues: { name: "", email: "", password: "" },
    validationLogic: revalidateLogic(),
    validators: { onDynamic: signUpSchema },
    onSubmit: ({ value }) => {
      signUp.mutate(v.parse(signUpSchema, value), {
        onSuccess: () => navigate({ to: "/check-email" }),
      });
    },
  });
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <FieldGroup>
        <form.Field name="name">
          {(field) => (
            <FormTextField
              autoComplete="name"
              field={field}
              label={m.auth_name_label()}
            />
          )}
        </form.Field>
        <form.Field name="email">
          {(field) => (
            <FormTextField
              autoComplete="email"
              field={field}
              label={m.auth_email_label()}
              type="email"
            />
          )}
        </form.Field>
        <form.Field name="password">
          {(field) => (
            <FormTextField
              autoComplete="new-password"
              field={field}
              label={m.auth_password_label()}
              type="password"
            />
          )}
        </form.Field>
        <Button disabled={signUp.isPending} type="submit">
          {m.auth_sign_up_submit()}
        </Button>
      </FieldGroup>
    </form>
  );
}
