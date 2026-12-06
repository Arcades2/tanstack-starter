import { createStart } from "@tanstack/react-start";
import { appErrorAdapter } from "@/lib/app-error";
import { csrfMiddleware } from "@/middleware/csrf";
import { errorMiddleware } from "@/middleware/errors";
import { noindexMiddleware } from "@/middleware/noindex";
import { requestLoggingMiddleware } from "@/middleware/request-logging";

export const startInstance = createStart(() => ({
  requestMiddleware: [
    requestLoggingMiddleware,
    csrfMiddleware,
    noindexMiddleware,
  ],
  functionMiddleware: [errorMiddleware],
  serializationAdapters: [appErrorAdapter],
}));
