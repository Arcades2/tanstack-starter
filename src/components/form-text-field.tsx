import type { AnyFieldApi } from "@tanstack/react-form";
import { Field, FieldError, FieldLabel } from "@/ui/field";
import { Input } from "@/ui/input";

// A labelled input bound to a TanStack Form field, with its validation
// errors under it (docs/conventions/forms.md).
export function FormTextField({
  field,
  label,
  type = "text",
  autoComplete,
}: {
  field: AnyFieldApi;
  label: string;
  type?: "text" | "email" | "password" | "search";
  autoComplete?: string;
}) {
  const showErrors = field.state.meta.errors.length > 0;
  return (
    <Field data-invalid={showErrors || undefined}>
      <FieldLabel htmlFor={field.name}>{label}</FieldLabel>
      <Input
        aria-invalid={showErrors || undefined}
        autoComplete={autoComplete}
        id={field.name}
        name={field.name}
        onBlur={field.handleBlur}
        onChange={(event) => field.handleChange(event.target.value)}
        type={type}
        value={field.state.value}
      />
      {showErrors ? <FieldError errors={field.state.meta.errors} /> : null}
    </Field>
  );
}
