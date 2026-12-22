import "@/platform/sentry.server";

import handler, { createServerEntry } from "@tanstack/react-start/server-entry";
import { startMocks } from "@/mocks/start.server";
import { paraglideMiddleware } from "@/paraglide/server";

startMocks();

export default createServerEntry({
  fetch(request) {
    return paraglideMiddleware(request, () => handler.fetch(request));
  },
});
