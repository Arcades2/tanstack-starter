import { revalidateLogic } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import * as v from "valibot";
import { useAppForm } from "@/components/app-form";
import { passwordMinLength } from "@/domain/auth/constants";
import { authMutations } from "@/domain/auth/mutations";
import { m } from "@/paraglide/messages";
import { FieldGroup } from "@/ui/field";

const resetPasswordSchema = v.object({
  newPassword: v.pipe(
    v.string(),
    v.minLength(passwordMinLength, () =>
      m.auth_password_too_short({ min: passwordMinLength }),
    ),
  ),
});

export type ResetPasswordFormProps = { token: string };

// Sets the new password with the token of the reset password email, then
// sends the user to sign in with it.
export function ResetPasswordForm({ token }: ResetPasswordFormProps) {
  const navigate = useNavigate();
  const resetPassword = useMutation(authMutations.resetPassword());
  const form = useAppForm({
    defaultValues: { newPassword: "" },
    validationLogic: revalidateLogic(),
    validators: { onDynamic: resetPasswordSchema },
    onSubmit: async ({ value }) => {
      const { newPassword } = v.parse(resetPasswordSchema, value);
      await resetPassword.mutateAsync({ token, newPassword });
      // The sign-in page does not show that the password changed.
      toast.success(m.auth_reset_password_done());
      await navigate({ to: "/sign-in" });
    },
  });
  return (
    <form.AppForm>
      <form.Form>
        <FieldGroup>
          <form.AppField name="newPassword">
            {(field) => (
              <field.TextField
                autoComplete="new-password"
                label={m.auth_new_password_label()}
                type="password"
              />
            )}
          </form.AppField>
          <form.SubmitButton>
            {m.auth_reset_password_submit()}
          </form.SubmitButton>
        </FieldGroup>
      </form.Form>
    </form.AppForm>
  );
}
