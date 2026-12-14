import { createIsomorphicFn } from "@tanstack/react-start";
import { setResponseStatus } from "@tanstack/react-start/server";
import { AppError, type AppErrorCode } from "./app-error";

const setStatus = createIsomorphicFn()
  .server((status: number) => {
    setResponseStatus(status);
  })
  .client(() => {});

// An AppError to throw from a beforeLoad or a loader: the page renders the
// ErrorView, and during SSR the response takes the error's status (403 for
// FORBIDDEN) instead of the router's 500. It sets the status when called, so
// call it only in a throw. A missing resource is notFound(), never this.
export function pageError(code: Exclude<AppErrorCode, "NOT_FOUND">): AppError {
  const error = new AppError(code);
  setStatus(error.status);
  return error;
}
