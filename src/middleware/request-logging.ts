import { createMiddleware } from "@tanstack/react-start";
import { log } from "@/platform/logger.server";
import { runWithRequestContext } from "@/platform/request-context.server";

// Gives every log line of a request its request id, and logs one
// http.request line per request. Netlify sets x-nf-request-id.
export const requestLoggingMiddleware = createMiddleware().server(
  ({ request, next }) => {
    const requestId =
      request.headers.get("x-nf-request-id") ?? crypto.randomUUID();

    return runWithRequestContext({ requestId }, async () => {
      const startedAt = performance.now();
      const logRequest = (status: number) => {
        log.info("http.request", {
          method: request.method,
          path: new URL(request.url).pathname,
          status,
          durationMs: Math.round(performance.now() - startedAt),
        });
      };

      try {
        const result = await next();
        logRequest(result.response.status);
        return result;
      } catch (error) {
        logRequest(500);
        throw error;
      }
    });
  },
);
