import { describe, expect, test } from "vitest";
import {
  formatDate,
  formatLanguageName,
  formatNumber,
  formatRelative,
} from "./format";

// Noon UTC: the same calendar day in every time zone the tests may run in.
const releaseDay = new Date("2026-03-09T12:00:00Z");

describe("formatDate", () => {
  test("writes a short date in the locale's order", () => {
    expect(formatDate(releaseDay, "short", "en")).toBe("3/9/26");
    expect(formatDate(releaseDay, "short", "fr")).toBe("09/03/2026");
  });

  test("spells the month out in the long style", () => {
    expect(formatDate(releaseDay, "long", "en")).toBe("March 9, 2026");
    expect(formatDate(releaseDay, "long", "fr")).toBe("9 mars 2026");
  });
});

describe("formatRelative", () => {
  test("says how many days ago a date was", () => {
    const now = new Date("2026-03-09T12:00:00Z");
    expect(
      formatRelative(new Date("2026-03-08T12:00:00Z"), { now, locale: "en" }),
    ).toBe("yesterday");
    expect(
      formatRelative(new Date("2026-03-06T12:00:00Z"), { now, locale: "fr" }),
    ).toBe("il y a 3 jours");
  });

  test("picks the unit that fits the gap", () => {
    const now = new Date("2026-03-09T12:00:00Z");
    expect(
      formatRelative(new Date("2026-03-09T11:55:00Z"), { now, locale: "en" }),
    ).toBe("5 minutes ago");
    expect(
      formatRelative(new Date("2026-03-09T09:00:00Z"), { now, locale: "en" }),
    ).toBe("3 hours ago");
    expect(
      formatRelative(new Date("2026-01-09T12:00:00Z"), { now, locale: "en" }),
    ).toBe("2 months ago");
    expect(
      formatRelative(new Date("2026-03-09T14:00:00Z"), { now, locale: "fr" }),
    ).toBe("dans 2 heures");
  });
});

// French groups digits with a narrow no-break space (U+202F) and puts a
// no-break space (U+00A0) before %.
describe("formatNumber", () => {
  test("groups digits and writes decimals the locale's way", () => {
    expect(formatNumber(1234.5, "decimal", "en")).toBe("1,234.5");
    expect(formatNumber(1234.5, "decimal", "fr")).toBe("1\u202f234,5");
  });

  test("writes a ratio as a percentage", () => {
    expect(formatNumber(0.25, "percent", "en")).toBe("25%");
    expect(formatNumber(0.25, "percent", "fr")).toBe("25\u00a0%");
  });
});

describe("formatLanguageName", () => {
  test("names a language in that language, capitalized", () => {
    expect(formatLanguageName("en")).toBe("English");
    expect(formatLanguageName("fr")).toBe("Français");
  });
});
