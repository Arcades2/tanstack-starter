import { isNotFound, isRedirect } from "@tanstack/react-router";
import { AppError } from "@/lib/app-error";
import type { Log } from "@/platform/logger.server";
import { getRequestContext } from "@/platform/request-context.server";

// Lets an AppError, a redirect or a notFound through. Anything else is a bug:
// logged with its stack, then replaced by AppError("INTERNAL"), which carries
// the request id the user can quote.
export async function hideUnexpectedErrors<T>(
  log: Log,
  handler: () => Promise<T>,
): Promise<T> {
  try {
    return await handler();
  } catch (error) {
    if (error instanceof AppError) {
      log.debug("http.app_error", { code: error.code });
      throw error;
    }
    if (isRedirect(error) || isNotFound(error)) {
      throw error;
    }
    log.error("http.unexpected_error", error);
    throw new AppError("INTERNAL", {
      requestId: getRequestContext()?.requestId,
    });
  }
}
