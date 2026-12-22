import type { ErrorEvent, Exception } from "@sentry/tanstackstart-react";
import { isNotFound, isRedirect } from "@tanstack/react-router";
import { AppError } from "./app-error";
import { redactEmails } from "./redact-emails";

export const errorsOnlyOptions = {
  tracesSampleRate: 0,
  dataCollection: {
    userInfo: false,
    cookies: false,
    httpHeaders: false,
    httpBodies: [],
    urlQueryParams: false,
    databaseQueryData: false,
    stackFrameVariables: false,
  },
};

export function isExpectedError(error: unknown): boolean {
  return error instanceof AppError || isRedirect(error) || isNotFound(error);
}

export function scrubEvent({ extra, ...event }: ErrorEvent): ErrorEvent {
  return {
    ...event,
    ...(event.message !== undefined && { message: scrubText(event.message) }),
    ...(event.exception && {
      exception: {
        values: event.exception.values?.map(scrubException),
      },
    }),
    ...(event.request && {
      request: { url: withoutQuery(event.request.url) },
    }),
  };
}

function scrubException(exception: Exception): Exception {
  return {
    ...exception,
    value: exception.value && scrubText(exception.value),
    ...(exception.stacktrace && {
      stacktrace: {
        ...exception.stacktrace,
        frames: exception.stacktrace.frames?.map((frame) => ({
          ...frame,
          filename: withoutQuery(frame.filename),
        })),
      },
    }),
  };
}

function withoutQuery(url: string | undefined): string | undefined {
  return url?.replace(queryAndHashPattern, "");
}

function scrubText(text: string): string {
  return redactEmails(
    text
      .replace(queryParamsPattern, "\nparams: [redacted]")
      .replace(quotedValuePattern, ': "[redacted]"'),
  );
}

const queryParamsPattern = /\nparams: [\s\S]*/; // the end of a DrizzleQueryError's message
const quotedValuePattern = /: "[\s\S]*"$/; // Postgres: invalid input syntax for type uuid: "…"
const queryAndHashPattern = /[?#].*$/; // from the first ? or # of a URL
