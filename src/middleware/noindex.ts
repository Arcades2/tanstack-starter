import { createMiddleware } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { isProduction } from "@/platform/env.server";

export const noindexMiddleware = createMiddleware().server(({ next }) => {
  if (!isProduction) {
    setResponseHeader("X-Robots-Tag", "noindex");
  }
  return next();
});
