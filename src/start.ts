import { createStart } from "@tanstack/react-start";
import { noindexMiddleware } from "@/middleware/noindex";
import { requestLoggingMiddleware } from "@/middleware/request-logging";

export const startInstance = createStart(() => ({
  requestMiddleware: [requestLoggingMiddleware, noindexMiddleware],
}));
