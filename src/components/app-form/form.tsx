import type { ComponentProps } from "react";
import { AppError } from "@/lib/app-error";
import { useFormContext } from "./form-context";

export type FormProps = Omit<ComponentProps<"form">, "noValidate" | "onSubmit">;

// The form element: it submits through TanStack Form, which validates with
// the form's schema instead of the browser.
export function Form(props: FormProps) {
  const form = useFormContext();
  return (
    <form
      {...props}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        form.handleSubmit().catch(ignoreAppError);
      }}
    />
  );
}

// A refused mutation rejects onSubmit with an AppError, which the
// MutationCache already showed as a toast; anything else is a bug and stays
// unhandled.
function ignoreAppError(error: unknown) {
  if (!(error instanceof AppError)) {
    throw error;
  }
}
