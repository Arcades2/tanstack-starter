import { revalidateLogic, useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import * as v from "valibot";
import { resetPasswordMutationOptions } from "@/domain/auth/api";
import { passwordMinLength } from "@/domain/auth/rules";
import { m } from "@/paraglide/messages";
import { Button } from "@/ui/button";
import { FieldGroup } from "@/ui/field";
import { FormTextField } from "./form-text-field";

const resetPasswordSchema = v.object({
  newPassword: v.pipe(
    v.string(),
    v.minLength(passwordMinLength, () =>
      m.auth_password_too_short({ min: passwordMinLength }),
    ),
  ),
});

// Sets the new password with the token of the reset password email, then
// sends the user to sign in with it.
export function ResetPasswordForm({ token }: { token: string }) {
  const navigate = useNavigate();
  const resetPassword = useMutation(resetPasswordMutationOptions);
  const form = useForm({
    defaultValues: { newPassword: "" },
    validationLogic: revalidateLogic(),
    validators: { onDynamic: resetPasswordSchema },
    onSubmit: ({ value }) => {
      const { newPassword } = v.parse(resetPasswordSchema, value);
      resetPassword.mutate(
        { token, newPassword },
        {
          // The sign-in page does not show that the password changed.
          onSuccess: () => {
            toast.success(m.auth_reset_password_done());
            return navigate({ to: "/sign-in" });
          },
        },
      );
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
        <form.Field name="newPassword">
          {(field) => (
            <FormTextField
              autoComplete="new-password"
              field={field}
              label={m.auth_new_password_label()}
              type="password"
            />
          )}
        </form.Field>
        <Button disabled={resetPassword.isPending} type="submit">
          {m.auth_reset_password_submit()}
        </Button>
      </FieldGroup>
    </form>
  );
}
