import type { AnyFieldApi } from "@tanstack/react-form";
import { m } from "@/paraglide/messages";
import { Field, FieldError, FieldLabel } from "@/ui/field";
import { Textarea } from "@/ui/textarea";

// The text of the post: a textarea that grows with it, with its validation
// errors under it.
export function PostBodyField({ field }: { field: AnyFieldApi }) {
  const showErrors = field.state.meta.errors.length > 0;
  return (
    <Field data-invalid={showErrors || undefined}>
      <FieldLabel htmlFor={field.name}>{m.posts_body_label()}</FieldLabel>
      <Textarea
        aria-invalid={showErrors || undefined}
        className="min-h-64"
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
