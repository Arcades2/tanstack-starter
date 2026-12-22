import { describe, expect, test } from "vitest";
import { parseTheme, resolveTheme } from "@/lib/theme";

describe("parseTheme", () => {
  test("keeps a stored theme", () => {
    expect(parseTheme("dark")).toBe("dark");
    expect(parseTheme("light")).toBe("light");
    expect(parseTheme("system")).toBe("system");
  });

  test("falls back to system when nothing valid is stored", () => {
    expect(parseTheme(null)).toBe("system");
    expect(parseTheme("purple")).toBe("system");
  });
});

describe("resolveTheme", () => {
  test("follows the browser's preference for system", () => {
    expect(resolveTheme("system", true)).toBe("dark");
    expect(resolveTheme("system", false)).toBe("light");
  });

  test("keeps an explicit choice whatever the browser prefers", () => {
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
  });
});
