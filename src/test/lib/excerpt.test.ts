import { expect, test } from "vitest";
import { excerpt } from "@/lib/excerpt";

test("puts a short text on one line", () => {
  expect(excerpt("First paragraph.\n\n  Second paragraph. ")).toBe(
    "First paragraph. Second paragraph.",
  );
});

test("cuts a long text with an ellipsis, at the length given", () => {
  expect(excerpt("The Analytical Engine weaves patterns", 12)).toBe(
    "The Analyti…",
  );
});
