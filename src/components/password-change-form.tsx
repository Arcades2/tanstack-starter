import { revalidateLogic } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import * as v from "valibot";
import { useAppForm } from "@/components/app-form";
import { passwordMinLength } from "@/domain/auth/constants";
import { authMutations } from "@/domain/auth/mutations";
import { m } from "@/paraglide/messages";
import { FieldGroup } from "@/ui/field";

// Changes the password; every other device is signed out.
export function PasswordChangeForm() {
  const changePassword = useMutation(authMutations.changePassword());
  const form = useAppForm({
    defaultValues: emptyPasswords,
    validationLogic: revalidateLogic(),
    validators: { onDynamic: passwordChangeSchema },
    onSubmit: async ({ value, formApi }) => {
      await changePassword.mutateAsync(v.parse(passwordChangeSchema, value));
      formApi.reset(emptyPasswords);
      toast.success(m.auth_password_changed());
    },
  });
  return (
    <form.AppForm>
      <form.Form>
        <FieldGroup>
          <form.AppField name="currentPassword">
            {(field) => (
              <field.TextField
                autoComplete="current-password"
                label={m.auth_current_password_label()}
                type="password"
              />
            )}
          </form.AppField>
          <form.AppField name="newPassword">
            {(field) => (
              <field.TextField
                autoComplete="new-password"
                label={m.auth_new_password_label()}
                type="password"
              />
            )}
          </form.AppField>
          <form.SubmitButton className="self-start">
            {m.auth_password_change_submit()}
          </form.SubmitButton>
        </FieldGroup>
      </form.Form>
    </form.AppForm>
  );
}

const passwordChangeSchema = v.object({
  currentPassword: v.pipe(
    v.string(),
    v.nonEmpty(() => m.auth_password_required()),
  ),
  newPassword: v.pipe(
    v.string(),
    v.minLength(passwordMinLength, () =>
      m.auth_password_too_short({ min: passwordMinLength }),
    ),
  ),
});

const emptyPasswords = { currentPassword: "", newPassword: "" };
