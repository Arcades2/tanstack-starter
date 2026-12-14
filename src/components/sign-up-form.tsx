import { revalidateLogic, useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import * as v from "valibot";
import { signUpMutationOptions } from "@/domain/auth/api";
import { signUpSchema } from "@/domain/auth/schemas";
import { m } from "@/paraglide/messages";
import { Button } from "@/ui/button";
import { FieldGroup } from "@/ui/field";
import { FormTextField } from "./form-text-field";

export function SignUpForm() {
  const navigate = useNavigate();
  const signUp = useMutation(signUpMutationOptions);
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
