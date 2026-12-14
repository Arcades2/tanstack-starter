import * as v from "valibot";
import { AppError } from "./app-error";
import { validationConfig } from "./validation-messages";

// The validator of a server function: `.validator(validate(schema))`. The
// form already checked what the function expects, so an invalid input is a
// client that bypassed it: AppError("VALIDATION"), shown as a toast.
export function validate<TSchema extends v.GenericSchema>(schema: TSchema) {
  return (input: v.InferInput<TSchema>): v.InferOutput<TSchema> => {
    const result = v.safeParse(schema, input, validationConfig());
    if (!result.success) {
      throw new AppError("VALIDATION");
    }
    return result.output;
  };
}
