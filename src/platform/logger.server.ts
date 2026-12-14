import { type DestinationStream, type LevelWithSilent, pino } from "pino";
import { env } from "./env.server";
import { getRequestContext } from "./request-context.server";

// "<feature>.<what happened, past tense>": "comments.comment_added".
type LogEvent = `${string}.${string}`;
type LogFields = Record<string, unknown>;

// A safety net: the Invariant is to log ids only, never what a user typed.
const sensitiveKeys = [
  "password",
  "token",
  "secret",
  "authorization",
  "cookie",
  "email",
];
const redactPaths = [
  ...sensitiveKeys,
  ...sensitiveKeys.map((key) => `*.${key}`),
  "headers.*",
];

// For text a library writes, which redact cannot reach: better-auth logs
// sentences with the user's address in them.
const emailPattern = /[^\s@,;:<>()"']+@[^\s@,;:<>()"']+\.[^\s@,;:<>()"']+/g;

export function redactEmails(text: string): string {
  return text.replace(emailPattern, "[redacted]");
}

export function createLog({
  destination,
  level,
}: {
  destination: DestinationStream;
  level: LevelWithSilent;
}) {
  const logger = pino(
    {
      level,
      // pid and hostname mean nothing in a Netlify Function.
      base: null,
      messageKey: "event",
      formatters: { level: (label) => ({ level: label }) },
      redact: { paths: redactPaths, censor: "[redacted]" },
      mixin: () => ({ ...getRequestContext() }),
    },
    destination,
  );

  return {
    info: (event: LogEvent, fields?: LogFields) => {
      logger.info(fields ?? {}, event);
    },
    warn: (event: LogEvent, fields?: LogFields) => {
      logger.warn(fields ?? {}, event);
    },
    error: (event: LogEvent, error: unknown, fields?: LogFields) => {
      logger.error({ ...fields, err: error }, event);
    },
    debug: (event: LogEvent, fields?: LogFields) => {
      logger.debug(fields ?? {}, event);
    },
  };
}

export type Log = ReturnType<typeof createLog>;

async function stdout(): Promise<DestinationStream> {
  if (import.meta.env.DEV) {
    const { default: pretty } = await import("pino-pretty");
    return pretty({ sync: true });
  }
  return pino.destination({ sync: true });
}

export const log = createLog({
  destination: await stdout(),
  level: env.LOG_LEVEL,
});
