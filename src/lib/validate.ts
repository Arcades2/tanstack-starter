import * as v from "valibot";
import { AppError } from "./app-error";
import { validationConfig } from "./validation-messages";

export function validate<TSchema extends v.GenericSchema>(schema: TSchema) {
  return (input: v.InferInput<TSchema>): v.InferOutput<TSchema> => {
    const result = v.safeParse(schema, input, validationConfig());
    if (!result.success) {
      throw new AppError("VALIDATION");
    }
    return result.output;
  };
}
