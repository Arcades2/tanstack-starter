import type { ComponentProps } from "react";
import { AppError } from "@/lib/app-error";
import { useFormContext } from "./form-context";

export type FormProps = Omit<ComponentProps<"form">, "noValidate" | "onSubmit">;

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

function ignoreAppError(error: unknown) {
  if (!(error instanceof AppError)) {
    throw error;
  }
}
