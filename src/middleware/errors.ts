import { createMiddleware } from "@tanstack/react-start";
import { log } from "@/platform/logger.server";
import { hideUnexpectedErrors } from "./hide-unexpected-errors.server";

// Runs around every server function (`functionMiddleware` in src/start.ts),
// so an unexpected error never reaches the client.
export const errorMiddleware = createMiddleware({ type: "function" }).server(
  ({ next }) => hideUnexpectedErrors(log, next),
);
