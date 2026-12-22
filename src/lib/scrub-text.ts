import { redactEmails } from "./redact-emails";

export function scrubText(text: string): string {
  return redactEmails(
    text
      .replace(queryParamsPattern, "\nparams: [redacted]")
      .replace(quotedValuePattern, ': "[redacted]"'),
  );
}

const queryParamsPattern = /\nparams: [\s\S]*/; // the end of a DrizzleQueryError's message
const quotedValuePattern = /: "[\s\S]*"$/; // Postgres: invalid input syntax for type uuid: "…"
