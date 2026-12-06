import { createRouter } from "@tanstack/react-router";
import { setBrowserValidationLocale } from "@/lib/validation-messages";
import { routeTree } from "./routeTree.gen";

export function getRouter() {
  setBrowserValidationLocale();
  return createRouter({ routeTree, scrollRestoration: true });
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
