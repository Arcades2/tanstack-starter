import {
  browserApiErrorsIntegration,
  dedupeIntegration,
  eventFiltersIntegration,
  functionToStringIntegration,
  globalHandlersIntegration,
  httpContextIntegration,
  init,
  linkedErrorsIntegration,
  reactErrorHandler,
} from "@sentry/tanstackstart-react";
import type { HydrationOptions } from "react-dom/client";
import {
  errorsOnlyOptions,
  isExpectedError,
  scrubEvent,
} from "@/lib/error-reporting";

export function startErrorReporting({
  dsn,
  environment,
}: {
  dsn: string;
  environment: string;
}): HydrationOptions {
  init({
    ...errorsOnlyOptions,
    dsn,
    environment,
    beforeSend: (event, { originalException }) =>
      isExpectedError(originalException) ? null : scrubEvent(event),
    defaultIntegrations: [
      eventFiltersIntegration(),
      functionToStringIntegration(),
      browserApiErrorsIntegration(),
      globalHandlersIntegration(),
      linkedErrorsIntegration(),
      dedupeIntegration(),
      httpContextIntegration(),
    ],
  });
  return {
    onUncaughtError: reactErrorHandler(),
    onCaughtError: reactErrorHandler(),
    onRecoverableError: reactErrorHandler(),
  };
}
