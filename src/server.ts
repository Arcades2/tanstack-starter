import "@/platform/sentry.server";

import handler, { createServerEntry } from "@tanstack/react-start/server-entry";
import { guardCdnCache } from "@/middleware/cdn-cache.server";
import { startMocks } from "@/mocks/start.server";
import { paraglideMiddleware } from "@/paraglide/server";

startMocks();

export default createServerEntry({
  fetch(request) {
    return guardCdnCache(request, () =>
      paraglideMiddleware(request, () => handler.fetch(request)),
    );
  },
});
