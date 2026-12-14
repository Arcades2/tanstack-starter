import { revalidateLogic } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import * as v from "valibot";
import { useAppForm } from "@/components/app-form";
import { authMutations } from "@/domain/auth/mutations";
import { m } from "@/paraglide/messages";
import { FieldGroup } from "@/ui/field";

// Asks for the reset password email, then says it is sent in place of the
// form, without telling whether the address has an account.
export function ForgotPasswordForm() {
  const requestReset = useMutation(authMutations.requestPasswordReset());
  const form = useAppForm({
    defaultValues: { email: "" },
    validationLogic: revalidateLogic(),
    validators: { onDynamic: forgotPasswordSchema },
    onSubmit: async ({ value }) => {
      await requestReset.mutateAsync(v.parse(forgotPasswordSchema, value));
    },
  });
  if (requestReset.isSuccess) {
    return <p role="status">{m.auth_forgot_password_sent()}</p>;
  }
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
          <form.SubmitButton>
            {m.auth_forgot_password_submit()}
          </form.SubmitButton>
        </FieldGroup>
      </form.Form>
    </form.AppForm>
  );
}

const forgotPasswordSchema = v.object({
  email: v.pipe(
    v.string(),
    v.trim(),
    v.email(() => m.auth_email_invalid()),
  ),
});
