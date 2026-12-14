import { createIsomorphicFn } from "@tanstack/react-start";
import { getCookie } from "@tanstack/react-start/server";

export function readSidebarOpen(): boolean {
  return readCookie() !== "false";
}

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
