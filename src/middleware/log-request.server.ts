import { isExpectedError } from "@/lib/error-reporting";
import type { Log } from "@/platform/logger.server";
import { runWithRequestContext } from "@/platform/request-context.server";

export function logRequest<T extends { response: Response }>(
  log: Log,
  request: Request,
  next: () => T | Promise<T>,
): Promise<T> {
  const requestId =
    request.headers.get("x-nf-request-id") ?? crypto.randomUUID();

  return runWithRequestContext({ requestId }, async () => {
    const startedAt = performance.now();
    const logStatus = (status: number) => {
      log.info("http.request", {
        method: request.method,
        path: new URL(request.url).pathname,
        status,
        durationMs: Math.round(performance.now() - startedAt),
      });
    };

    try {
      const result = await next();
      logStatus(result.response.status);
      return result;
    } catch (error) {
      if (!isExpectedError(error)) {
        log.error("http.unexpected_error", error);
      }
      logStatus(500);
      throw error;
    }
  });
}
