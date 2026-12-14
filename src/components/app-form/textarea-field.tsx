import { Field, FieldError, FieldLabel } from "@/ui/field";
import { Textarea } from "@/ui/textarea";
import { useFieldContext } from "./form-context";

export type TextareaFieldProps = {
  label: string;
  className?: string;
};

// A labelled textarea bound to its TanStack Form field, with its validation
// errors under it. It grows with its text.
export function TextareaField({ label, className }: TextareaFieldProps) {
  const field = useFieldContext<string>();
  const showErrors = field.state.meta.errors.length > 0;
  return (
    <Field data-invalid={showErrors || undefined}>
      <FieldLabel htmlFor={field.name}>{label}</FieldLabel>
      <Textarea
        aria-invalid={showErrors || undefined}
        className={className}
        id={field.name}
        name={field.name}
        onBlur={field.handleBlur}
        onChange={(event) => field.handleChange(event.target.value)}
        value={field.state.value}
      />
      {showErrors ? <FieldError errors={field.state.meta.errors} /> : null}
    </Field>
  );
}
