import { revalidateLogic } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import * as v from "valibot";
import { useAppForm } from "@/components/app-form";
import { passwordMinLength } from "@/domain/auth/constants";
import { authMutations } from "@/domain/auth/mutations";
import { m } from "@/paraglide/messages";
import { FieldGroup } from "@/ui/field";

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
  const form = useAppForm({
    defaultValues: { name: "", email: "", password: "" },
    validationLogic: revalidateLogic(),
    validators: { onDynamic: signUpSchema },
    onSubmit: async ({ value }) => {
      await signUp.mutateAsync(v.parse(signUpSchema, value));
      await navigate({ to: "/check-email" });
    },
  });
  return (
    <form.AppForm>
      <form.Form>
        <FieldGroup>
          <form.AppField name="name">
            {(field) => (
              <field.TextField
                autoComplete="name"
                label={m.auth_name_label()}
              />
            )}
          </form.AppField>
          <form.AppField name="email">
            {(field) => (
              <field.TextField
                autoComplete="email"
                label={m.auth_email_label()}
                type="email"
              />
            )}
          </form.AppField>
          <form.AppField name="password">
            {(field) => (
              <field.TextField
                autoComplete="new-password"
                label={m.auth_password_label()}
                type="password"
              />
            )}
          </form.AppField>
          <form.SubmitButton>{m.auth_sign_up_submit()}</form.SubmitButton>
        </FieldGroup>
      </form.Form>
    </form.AppForm>
  );
}
