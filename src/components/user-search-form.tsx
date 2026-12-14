import { revalidateLogic } from "@tanstack/react-form";
import { useNavigate } from "@tanstack/react-router";
import { SearchIcon } from "lucide-react";
import * as v from "valibot";
import { useAppForm } from "@/components/app-form";
import { m } from "@/paraglide/messages";

const userSearchSchema = v.object({
  search: v.pipe(v.string(), v.trim()),
});

export type UserSearchFormProps = { search: string };

// Filters the administration's list by email, from its first page.
export function UserSearchForm({ search }: UserSearchFormProps) {
  const navigate = useNavigate();
  const form = useAppForm({
    defaultValues: { search },
    validationLogic: revalidateLogic(),
    validators: { onDynamic: userSearchSchema },
    onSubmit: ({ value }) =>
      navigate({
        to: "/admin",
        search: { ...v.parse(userSearchSchema, value), page: 1 },
      }),
  });
  return (
    <search>
      <form.AppForm>
        <form.Form className="flex max-w-md items-end gap-2">
          <form.AppField name="search">
            {(field) => (
              <field.TextField
                label={m.auth_admin_search_label()}
                type="search"
              />
            )}
          </form.AppField>
          <form.SubmitButton variant="outline">
            <SearchIcon />
            {m.auth_admin_search_submit()}
          </form.SubmitButton>
        </form.Form>
      </form.AppForm>
    </search>
  );
}
