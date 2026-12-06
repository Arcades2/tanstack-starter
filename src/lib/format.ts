import { getLocale, type Locale } from "@/paraglide/runtime";

const dateStyles = {
  short: { dateStyle: "short" },
  long: { dateStyle: "long" },
} satisfies Record<string, Intl.DateTimeFormatOptions>;

export type DateStyle = keyof typeof dateStyles;

export function formatDate(
  date: Date,
  style: DateStyle,
  locale: Locale = getLocale(),
): string {
  return new Intl.DateTimeFormat(locale, dateStyles[style]).format(date);
}

// From the largest unit down: a gap is written in the first unit it fills.
const relativeUnits: Array<{
  unit: Intl.RelativeTimeFormatUnit;
  seconds: number;
}> = [
  { unit: "year", seconds: 31_536_000 },
  { unit: "month", seconds: 2_592_000 },
  { unit: "week", seconds: 604_800 },
  { unit: "day", seconds: 86_400 },
  { unit: "hour", seconds: 3600 },
  { unit: "minute", seconds: 60 },
  { unit: "second", seconds: 1 },
];

export function formatRelative(
  date: Date,
  {
    now = new Date(),
    locale = getLocale(),
  }: { now?: Date; locale?: Locale } = {},
): string {
  const gap = (date.getTime() - now.getTime()) / 1000;
  const { unit, seconds } = relativeUnits.find(
    (candidate) => Math.abs(gap) >= candidate.seconds,
  ) ?? { unit: "second", seconds: 1 };
  return new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(
    Math.round(gap / seconds),
    unit,
  );
}

const numberStyles = {
  decimal: { style: "decimal" },
  percent: { style: "percent" },
} satisfies Record<string, Intl.NumberFormatOptions>;

export type NumberStyle = keyof typeof numberStyles;

export function formatNumber(
  value: number,
  style: NumberStyle,
  locale: Locale = getLocale(),
): string {
  return new Intl.NumberFormat(locale, numberStyles[style]).format(value);
}

// For a language picker: each language under its own name, so a reader finds
// theirs whatever the page's current locale.
export function formatLanguageName(locale: Locale): string {
  const name =
    new Intl.DisplayNames([locale], { type: "language" }).of(locale) ?? locale;
  return name.charAt(0).toLocaleUpperCase(locale) + name.slice(1);
}
