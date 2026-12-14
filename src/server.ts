import handler, { createServerEntry } from "@tanstack/react-start/server-entry";
import { startMocks } from "@/mocks/start.server";
import { paraglideMiddleware } from "@/paraglide/server";

// Mocks third-party APIs outside production (docs/conventions/mocks.md).
startMocks();

// Resolves the request's locale (cookie, then Accept-Language, then en) and
// keeps it in AsyncLocalStorage, so getLocale() answers for this request in
// every server function and render. URLs carry no locale, so the handler gets
// the original request, not the callback's copy.
export default createServerEntry({
  fetch(request) {
    return paraglideMiddleware(request, () => handler.fetch(request));
  },
});
