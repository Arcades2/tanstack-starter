import { createIsomorphicFn } from "@tanstack/react-start";
import { setResponseStatus } from "@tanstack/react-start/server";
import { AppError, type AppErrorCode } from "./app-error";

export function pageError(code: Exclude<AppErrorCode, "NOT_FOUND">): AppError {
  const error = new AppError(code);
  setStatus(error.status);
  return error;
}

const setStatus = createIsomorphicFn()
  .server((status: number) => {
    setResponseStatus(status);
  })
  .client(() => {});
