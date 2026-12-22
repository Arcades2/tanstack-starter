export function secondsUntilMidnight(now: Date, timeZone: string): number {
  const wallNow = wallClock(now.getTime(), timeZone);
  const wallMidnight = (Math.floor(wallNow / dayMs) + 1) * dayMs;
  const withOffsetAt = (instant: number) =>
    wallMidnight - (wallClock(instant, timeZone) - toSecond(instant));

  const withOffsetNow = withOffsetAt(now.getTime());
  const withOffsetThen = withOffsetAt(withOffsetNow);
  const earliest = Math.min(withOffsetNow, withOffsetThen);
  const midnight =
    wallClock(earliest, timeZone) >= wallMidnight
      ? earliest
      : Math.max(withOffsetNow, withOffsetThen);
  return Math.ceil((midnight - now.getTime()) / 1000);
}

function wallClock(instant: number, timeZone: string): number {
  const isoLike = new Intl.DateTimeFormat("sv-SE", {
    timeZone,
    dateStyle: "short",
    timeStyle: "medium",
  }).format(instant);
  return Date.parse(`${isoLike.replace(" ", "T")}Z`);
}

function toSecond(instant: number): number {
  return Math.floor(instant / 1000) * 1000;
}

const dayMs = 24 * 60 * 60 * 1000;
