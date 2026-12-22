import { type DestinationStream, type LevelWithSilent, pino } from "pino";
import { env } from "./env.server";
import { getRequestContext } from "./request-context.server";
import { type ReportError, reportError } from "./sentry.server";

export function createLog(dependencies: {
  destination: DestinationStream;
  level: LevelWithSilent;
  reportError: ReportError;
}) {
  const logger = pino(
    {
      level: dependencies.level,
      base: null,
      messageKey: "event",
      formatters: { level: (label) => ({ level: label }) },
      redact: { paths: redactPaths, censor: "[redacted]" },
      mixin: () => ({ ...getRequestContext() }),
    },
    dependencies.destination,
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
      dependencies.reportError(event, error);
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

export const log = createLog({
  destination: await stdout(),
  level: env.LOG_LEVEL,
  reportError,
});

type LogEvent = `${string}.${string}`;
type LogFields = Record<string, unknown>;
