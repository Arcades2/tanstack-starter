import * as v from "valibot";
import { describe, expect, test } from "vitest";
import { validationConfig } from "@/lib/validation-messages";

const email = v.pipe(v.string(), v.email());

describe("validationConfig", () => {
  test("writes Valibot's issues in the given locale", () => {
    const [issue] =
      v.safeParse(email, "nope", validationConfig("fr")).issues ?? [];
    expect(issue?.message).toBe('Email invalide: reçu "nope"');
  });
});
