import { revalidateLogic, useForm } from "@tanstack/react-form";
import { useMutation, useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import * as v from "valibot";
import { authMutations } from "@/domain/auth/mutations";
import { authQueries } from "@/domain/auth/queries";
import { m } from "@/paraglide/messages";
import { Button } from "@/ui/button";
import { FieldGroup } from "@/ui/field";
import { FormTextField } from "./form-text-field";

const profileNameSchema = v.object({
  name: v.pipe(
    v.string(),
    v.trim(),
    v.nonEmpty(() => m.auth_name_required()),
  ),
});

// The user's name, as the app shows it, and the form to change it.
export function ProfileNameForm() {
  const { data: session } = useSuspenseQuery(authQueries.session());
  const updateName = useMutation(authMutations.updateName());
  const form = useForm({
    defaultValues: { name: session?.user.name ?? "" },
    validationLogic: revalidateLogic(),
    validators: { onDynamic: profileNameSchema },
    onSubmit: ({ value }) => {
      updateName.mutate(v.parse(profileNameSchema, value), {
        onSuccess: () => toast.success(m.auth_profile_name_saved()),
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
        <Button
          className="self-start"
          disabled={updateName.isPending}
          type="submit"
        >
          {m.auth_profile_name_submit()}
        </Button>
      </FieldGroup>
    </form>
  );
}
