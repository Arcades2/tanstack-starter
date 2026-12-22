import "@/platform/sentry.server";

import handler, { createServerEntry } from "@tanstack/react-start/server-entry";
import { guardCdnCache } from "@/middleware/cdn-cache.server";
import { startMocks } from "@/mocks/start.server";
import { paraglideMiddleware } from "@/paraglide/server";

startMocks();

export default createServerEntry({
  async fetch(request) {
    const response = await paraglideMiddleware(request, () =>
      handler.fetch(request),
    );
    return guardCdnCache(request, response);
  },
});
