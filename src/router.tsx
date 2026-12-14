import { MutationCache, QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { setupRouterSsrQueryIntegration } from "@tanstack/react-router-ssr-query";
import { toast } from "sonner";
import { ErrorView, NotFoundView } from "@/components/error-view";
import { errorCode, errorMessage } from "@/lib/app-error";
import { setBrowserValidationLocale } from "@/lib/validation-messages";
import { routeTree } from "./routeTree.gen";

export function getRouter() {
  setBrowserValidationLocale();
  const queryClient = new QueryClient({
    mutationCache: new MutationCache({
      onError: (error) => {
        if (errorCode(error) === "UNAUTHENTICATED") {
          void router.navigate({
            to: "/sign-in",
            search: { redirect: router.state.location.href },
          });
          return;
        }
        toast.error(errorMessage(error));
      },
    }),
  });
  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    notFoundMode: "fuzzy",
    defaultNotFoundComponent: NotFoundView,
    defaultErrorComponent: ({ error }) => <ErrorView error={error} />,
  });
  setupRouterSsrQueryIntegration({ router, queryClient });
  return router;
}

declare module "@tanstack/react-router" {
  // biome-ignore lint/style/useConsistentTypeDefinitions: Register is the router's interface, extended by declaration merging.
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
