import { type DestinationStream, type LevelWithSilent, pino } from "pino";
import { scrubText } from "@/lib/scrub-text";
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
      serializers: { err: (error: unknown) => serializeError(error) },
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

function serializeError(
  error: unknown,
  causesLeft = maxLoggedCauses,
): Record<string, unknown> {
  if (!(error instanceof Error)) {
    return { type: typeof error };
  }
  const message = scrubText(error.message);
  return {
    type: error.constructor.name,
    message,
    stack: error.stack?.replace(error.message, () => message),
    ...("code" in error && { code: error.code }),
    ...(error.cause !== undefined &&
      causesLeft > 0 && {
        cause: serializeError(error.cause, causesLeft - 1),
      }),
  };
}

const maxLoggedCauses = 5; // a chain of causes may loop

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
