import { MutationCache, QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { setupRouterSsrQueryIntegration } from "@tanstack/react-router-ssr-query";
import { toast } from "sonner";
import { ErrorView, NotFoundView } from "@/components/error-view";
import { errorMessage } from "@/lib/app-error";
import { setBrowserValidationLocale } from "@/lib/validation-messages";
import { routeTree } from "./routeTree.gen";

export function getRouter() {
  setBrowserValidationLocale();
  const queryClient = new QueryClient({
    // A failed read shows the ErrorView of its page; a failed mutation
    // leaves the page as it is and says why in a toast.
    mutationCache: new MutationCache({
      onError: (error) => {
        toast.error(errorMessage(error));
      },
    }),
  });
  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    // A notFound() renders in the layout of the nearest route that matched.
    notFoundMode: "fuzzy",
    defaultNotFoundComponent: NotFoundView,
    defaultErrorComponent: ({ error }) => <ErrorView error={error} />,
  });
  setupRouterSsrQueryIntegration({ router, queryClient });
  return router;
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
