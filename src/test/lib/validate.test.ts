import * as v from "valibot";
import { describe, expect, test } from "vitest";
import { AppError } from "@/lib/app-error";
import { validate } from "@/lib/validate";

const schema = v.object({ page: v.pipe(v.number(), v.minValue(1)) });

describe("validate", () => {
  test("returns the schema's output", () => {
    expect(validate(schema)({ page: 2 })).toEqual({ page: 2 });
  });

  test("refuses an invalid input with VALIDATION", () => {
    expect(() => validate(schema)({ page: 0 })).toThrow(
      new AppError("VALIDATION"),
    );
  });
});
