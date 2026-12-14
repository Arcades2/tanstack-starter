import { createFormHook } from "@tanstack/react-form";
import { Form } from "./form";
import { fieldContext, formContext } from "./form-context";
import { SubmitButton } from "./submit-button";
import { TextField } from "./text-field";
import { TextareaField } from "./textarea-field";

// TanStack Form with the app's fields: `form.AppField` renders
// `field.TextField` or `field.TextareaField`, and `form.AppForm` wraps
// `form.Form` and `form.SubmitButton` (docs/conventions/forms.md).
export const { useAppForm } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: { TextField, TextareaField },
  formComponents: { Form, SubmitButton },
});
