import type { ComponentProps } from "react";
import { Button } from "@/ui/button";
import { useFormContext } from "./form-context";

export type SubmitButtonProps = Omit<
  ComponentProps<typeof Button>,
  "disabled" | "type"
>;

export function SubmitButton(props: SubmitButtonProps) {
  const form = useFormContext();
  return (
    <form.Subscribe selector={(state) => state.isSubmitting}>
      {(isSubmitting) => (
        <Button {...props} disabled={isSubmitting} type="submit" />
      )}
    </form.Subscribe>
  );
}
