import { revalidateLogic, useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import * as v from "valibot";
import { signedInHome } from "@/domain/auth/constants";
import { authMutations } from "@/domain/auth/mutations";
import { m } from "@/paraglide/messages";
import { Button } from "@/ui/button";
import { FieldGroup } from "@/ui/field";
import { FormTextField } from "./form-text-field";

// `redirect` is the page the user was sent away from, already checked to be
// a path of this app.
export function SignInForm({ redirect }: { redirect: string | undefined }) {
  const navigate = useNavigate();
  const signIn = useMutation(authMutations.signIn());
  const form = useForm({
    defaultValues: { email: "", password: "" },
    validationLogic: revalidateLogic(),
    validators: { onDynamic: signInSchema },
    onSubmit: ({ value }) => {
      signIn.mutate(v.parse(signInSchema, value), {
        onSuccess: () =>
          redirect === undefined
            ? navigate({ to: signedInHome })
            : navigate({ href: redirect }),
      });
    },
  });
  // il n'était pas prévu d'avoir un AppForm avec des field et formComponents ? il me semble qu'on avait parlé de ça mais ça n'est peut-être plus pertinent
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <FieldGroup>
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
              autoComplete="current-password"
              field={field}
              label={m.auth_password_label()}
              type="password"
            />
          )}
        </form.Field>
        <Button disabled={signIn.isPending} type="submit">
          {m.auth_sign_in_submit()}
        </Button>
      </FieldGroup>
    </form>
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
