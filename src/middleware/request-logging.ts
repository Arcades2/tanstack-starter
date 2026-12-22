import { createMiddleware } from "@tanstack/react-start";
import { log } from "@/platform/logger.server";
import { logRequest } from "./log-request.server";

export const requestLoggingMiddleware = createMiddleware().server(
  ({ request, next }) => logRequest(log, request, next),
);
