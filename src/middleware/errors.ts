import { createMiddleware } from "@tanstack/react-start";
import { log } from "@/platform/logger.server";
import { hideUnexpectedErrors } from "./hide-unexpected-errors.server";

export const errorMiddleware = createMiddleware({ type: "function" }).server(
  ({ next }) => hideUnexpectedErrors(log, next),
);
