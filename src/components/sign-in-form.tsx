import { revalidateLogic } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import * as v from "valibot";
import { useAppForm } from "@/components/app-form";
import { signedInHome } from "@/domain/auth/constants";
import { authMutations } from "@/domain/auth/mutations";
import { m } from "@/paraglide/messages";
import { FieldGroup } from "@/ui/field";

export type SignInFormProps = { redirect: string | undefined };

// `redirect` is the page the user was sent away from, already checked to be
// a path of this app.
export function SignInForm({ redirect }: SignInFormProps) {
  const navigate = useNavigate();
  const signIn = useMutation(authMutations.signIn());
  const form = useAppForm({
    defaultValues: { email: "", password: "" },
    validationLogic: revalidateLogic(),
    validators: { onDynamic: signInSchema },
    onSubmit: async ({ value }) => {
      await signIn.mutateAsync(v.parse(signInSchema, value));
      await (redirect === undefined
        ? navigate({ to: signedInHome })
        : navigate({ href: redirect }));
    },
  });
  return (
    <form.AppForm>
      <form.Form>
        <FieldGroup>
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
                autoComplete="current-password"
                label={m.auth_password_label()}
                type="password"
              />
            )}
          </form.AppField>
          <form.SubmitButton>{m.auth_sign_in_submit()}</form.SubmitButton>
        </FieldGroup>
      </form.Form>
    </form.AppForm>
  );
}

// globalement plutot mettre en bas les choses secondaires par rapport au fichier en cours. Ici c'est SignInForm que l'on veut voir en premier par exemple et non le schema. La règle est applicable ailleurs
// The form's own schema: its output is what authMutations.signIn() takes.
const signInSchema = v.object({
  email: v.pipe(
    v.string(),
    v.trim(),
    v.email(() => m.auth_email_invalid()),
  ),
  password: v.pipe(
    v.string(),
    v.nonEmpty(() => m.auth_password_required()),
  ),
});
