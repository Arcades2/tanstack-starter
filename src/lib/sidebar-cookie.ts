import { createIsomorphicFn } from "@tanstack/react-start";
import { getCookie } from "@tanstack/react-start/server";

// Whether the sidebar starts open: the server renders it as the user left
// it, so it does not flash open then collapse. Open until the user
// collapses it once.
export function readSidebarOpen(): boolean {
  return readCookie() !== "false";
}

// The cookie src/ui/sidebar.tsx writes each time the sidebar opens or
// collapses; its name is upstream's SIDEBAR_COOKIE_NAME.
const sidebarCookieName = "sidebar_state";

const readCookie = createIsomorphicFn()
  .server(() => getCookie(sidebarCookieName))
  .client(
    () =>
      document.cookie
        .split("; ")
        .find((cookie) => cookie.startsWith(`${sidebarCookieName}=`))
        ?.split("=")[1],
  );
