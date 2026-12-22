import { describe, expect, test } from "vitest";
import { secondsUntilMidnight } from "@/lib/seconds-until-midnight";

const hour = 3600;

describe("secondsUntilMidnight", () => {
  test("counts to the next midnight of the time zone, not of UTC", () => {
    const eveningInParis = new Date("2026-07-01T20:30:00Z");
    expect(secondsUntilMidnight(eveningInParis, "Europe/Paris")).toBe(
      1.5 * hour,
    );
    expect(secondsUntilMidnight(eveningInParis, "UTC")).toBe(3.5 * hour);
  });

  test("a whole day is left at midnight", () => {
    const midnightInParis = new Date("2026-07-01T22:00:00Z");
    expect(secondsUntilMidnight(midnightInParis, "Europe/Paris")).toBe(
      24 * hour,
    );
  });

  test("never rounds down to zero", () => {
    const lastInstant = new Date("2026-07-01T21:59:59.900Z");
    expect(secondsUntilMidnight(lastInstant, "Europe/Paris")).toBe(1);
  });

  test.each([
    { change: "forward", midnight: "2026-03-28T23:00:00Z", hours: 23 },
    { change: "back", midnight: "2026-10-24T22:00:00Z", hours: 25 },
  ])(
    "a day whose clocks go $change lasts $hours hours",
    ({ midnight, hours }) => {
      expect(secondsUntilMidnight(new Date(midnight), "Europe/Paris")).toBe(
        hours * hour,
      );
    },
  );

  test("a day that starts at 1:00, its midnight skipped, starts then", () => {
    const eveInSantiago = new Date("2026-09-06T03:30:00Z");
    expect(secondsUntilMidnight(eveInSantiago, "America/Santiago")).toBe(
      0.5 * hour,
    );
  });
});
