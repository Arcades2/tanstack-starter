import { isNotFound, isRedirect } from "@tanstack/react-router";
import { AppError } from "@/lib/app-error";
import type { Log } from "@/platform/logger.server";
import { getRequestContext } from "@/platform/request-context.server";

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
