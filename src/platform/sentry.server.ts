import { errorsOnlyOptions, scrubEvent } from "@/lib/error-reporting";
import { type RunInBackground, runInBackground } from "./background.server";
import { env } from "./env.server";
import { getRequestContext } from "./request-context.server";

export type ReportError = (event: string, error: unknown) => void;

export async function createErrorReporter({
  dsn,
  environment,
  background,
}: {
  dsn: string | undefined;
  environment: string | undefined;
  background: RunInBackground;
}): Promise<ReportError> {
  if (dsn === undefined) {
    return () => {};
  }
  const sentry = await import("@sentry/tanstackstart-react");
  sentry.init({
    ...errorsOnlyOptions,
    dsn,
    environment,
    enableRuntimeChannelInjection: false,
    beforeSend: scrubEvent,
    defaultIntegrations: [
      sentry.eventFiltersIntegration(),
      sentry.functionToStringIntegration(),
      sentry.linkedErrorsIntegration(),
      sentry.dedupeIntegration(),
      sentry.contextLinesIntegration(),
      sentry.nodeContextIntegration(),
      sentry.onUncaughtExceptionIntegration(),
      sentry.onUnhandledRejectionIntegration(),
    ],
  });

  return (event, error) => {
    const { requestId, userId, impersonatorId } = getRequestContext() ?? {};
    sentry.captureException(error ?? new Error(event), {
      tags: { event, requestId, impersonatorId },
      user: { id: userId },
    });
    background(sentry.flush(flushTimeoutMs));
  };
}

export const reportError = await createErrorReporter({
  dsn: env.SENTRY_DSN,
  environment: env.NETLIFY_CONTEXT,
  background: runInBackground,
});

const flushTimeoutMs = 5000; // well within the function's 60 s
