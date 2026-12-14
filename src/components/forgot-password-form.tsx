import { revalidateLogic, useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import * as v from "valibot";
import { requestPasswordResetMutationOptions } from "@/domain/auth/api";
import { m } from "@/paraglide/messages";
import { Button } from "@/ui/button";
import { FieldGroup } from "@/ui/field";
import { FormTextField } from "./form-text-field";

const forgotPasswordSchema = v.object({
  email: v.pipe(
    v.string(),
    v.trim(),
    v.email(() => m.auth_email_invalid()),
  ),
});

// Asks for the reset password email, then says it is sent in place of the
// form, without telling whether the address has an account.
export function ForgotPasswordForm() {
  const requestReset = useMutation(requestPasswordResetMutationOptions);
  const form = useForm({
    defaultValues: { email: "" },
    validationLogic: revalidateLogic(),
    validators: { onDynamic: forgotPasswordSchema },
    onSubmit: ({ value }) => {
      requestReset.mutate(v.parse(forgotPasswordSchema, value));
    },
  });
  if (requestReset.isSuccess) {
    return <p role="status">{m.auth_forgot_password_sent()}</p>;
  }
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
        <Button disabled={requestReset.isPending} type="submit">
          {m.auth_forgot_password_submit()}
        </Button>
      </FieldGroup>
    </form>
  );
}
