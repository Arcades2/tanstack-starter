import { createFormHookContexts } from "@tanstack/react-form";

// What the field and form components of useAppForm read their field and form
// from.
export const { fieldContext, formContext, useFieldContext, useFormContext } =
  createFormHookContexts();
