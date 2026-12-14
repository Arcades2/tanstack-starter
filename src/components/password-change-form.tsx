import { revalidateLogic, useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import * as v from "valibot";
import { changePasswordMutationOptions } from "@/domain/auth/api";
import { passwordMinLength } from "@/domain/auth/rules";
import { m } from "@/paraglide/messages";
import { Button } from "@/ui/button";
import { FieldGroup } from "@/ui/field";
import { FormTextField } from "./form-text-field";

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

// Changes the password; every other device is signed out.
export function PasswordChangeForm() {
  const changePassword = useMutation(changePasswordMutationOptions);
  const form = useForm({
    defaultValues: emptyPasswords,
    validationLogic: revalidateLogic(),
    validators: { onDynamic: passwordChangeSchema },
    onSubmit: ({ value, formApi }) => {
      changePassword.mutate(v.parse(passwordChangeSchema, value), {
        onSuccess: () => {
          formApi.reset(emptyPasswords);
          toast.success(m.auth_password_changed());
        },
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
        <form.Field name="currentPassword">
          {(field) => (
            <FormTextField
              autoComplete="current-password"
              field={field}
              label={m.auth_current_password_label()}
              type="password"
            />
          )}
        </form.Field>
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
        <Button
          className="self-start"
          disabled={changePassword.isPending}
          type="submit"
        >
          {m.auth_password_change_submit()}
        </Button>
      </FieldGroup>
    </form>
  );
}
