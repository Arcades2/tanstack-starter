import { createMiddleware } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { isProduction } from "@/platform/env.server";

// Keeps everything but production out of search engines: deploy previews,
// branch deploys and local builds. Fail-safe: an unknown context is not
// production.
export const noindexMiddleware = createMiddleware().server(({ next }) => {
  if (!isProduction) {
    setResponseHeader("X-Robots-Tag", "noindex");
  }
  return next();
});
