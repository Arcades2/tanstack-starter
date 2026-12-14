import { revalidateLogic, useForm } from "@tanstack/react-form";
import { useNavigate } from "@tanstack/react-router";
import { SearchIcon } from "lucide-react";
import * as v from "valibot";
import { m } from "@/paraglide/messages";
import { Button } from "@/ui/button";
import { FormTextField } from "./form-text-field";

const userSearchSchema = v.object({
  search: v.pipe(v.string(), v.trim()),
});

// Filters the administration's list by email, from its first page.
//
// Avec le nouveau datatable on donnera la possibilité de mettre le state du tableau dans l'url ou bien non
export function UserSearchForm({ search }: { search: string }) {
  const navigate = useNavigate();
  const form = useForm({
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
      <form
        className="flex max-w-md items-end gap-2"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void form.handleSubmit();
        }}
      >
        <form.Field name="search">
          {(field) => (
            <FormTextField
              field={field}
              label={m.auth_admin_search_label()}
              type="search"
            />
          )}
        </form.Field>
        <Button type="submit" variant="outline">
          <SearchIcon />
          {m.auth_admin_search_submit()}
        </Button>
      </form>
    </search>
  );
}
