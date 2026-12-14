import { revalidateLogic } from "@tanstack/react-form";
import { useMutation, useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import * as v from "valibot";
import { useAppForm } from "@/components/app-form";
import { authMutations } from "@/domain/auth/mutations";
import { authQueries } from "@/domain/auth/queries";
import { m } from "@/paraglide/messages";
import { FieldGroup } from "@/ui/field";

// The user's name, as the app shows it, and the form to change it.
export function ProfileNameForm() {
  const { data: session } = useSuspenseQuery(authQueries.session());
  const updateName = useMutation(authMutations.updateName());
  const form = useAppForm({
    defaultValues: { name: session?.user.name ?? "" },
    validationLogic: revalidateLogic(),
    validators: { onDynamic: profileNameSchema },
    onSubmit: async ({ value }) => {
      await updateName.mutateAsync(v.parse(profileNameSchema, value));
      toast.success(m.auth_profile_name_saved());
    },
  });
  return (
    <form.AppForm>
      <form.Form>
        <FieldGroup>
          <form.AppField name="name">
            {(field) => (
              <field.TextField
                autoComplete="name"
                label={m.auth_name_label()}
              />
            )}
          </form.AppField>
          <form.SubmitButton className="self-start">
            {m.auth_profile_name_submit()}
          </form.SubmitButton>
        </FieldGroup>
      </form.Form>
    </form.AppForm>
  );
}

const profileNameSchema = v.object({
  name: v.pipe(
    v.string(),
    v.trim(),
    v.nonEmpty(() => m.auth_name_required()),
  ),
});
