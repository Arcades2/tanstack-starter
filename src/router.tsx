import { MutationCache, QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { setupRouterSsrQueryIntegration } from "@tanstack/react-router-ssr-query";
import { toast } from "sonner";
import { ErrorView, NotFoundView } from "@/components/error-view";
import { errorCode, errorMessage } from "@/lib/app-error";
import { isExpectedError } from "@/lib/error-reporting";
import { setBrowserValidationLocale } from "@/lib/validation-messages";
import { routeTree } from "./routeTree.gen";

export function getRouter() {
  setBrowserValidationLocale();
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: defaultStaleTimeMs,
        retry: (failures, error) => failures < 1 && !isExpectedError(error),
      },
    },
    mutationCache: new MutationCache({
      onError: (error) => {
        if (errorCode(error) === "UNAUTHENTICATED") {
          queryClient.removeQueries();
          void router.navigate({
            to: "/sign-in",
            search: { redirect: router.state.location.href },
          });
          return;
        }
        toast.error(errorMessage(error));
      },
      onSettled: (_data, error, _variables, _onMutateResult, mutation) => {
        const queries = error === null ? mutation.meta?.queries : undefined;
        if (queries === "keep") {
          return;
        }
        if (queries === "remove") {
          queryClient.removeQueries();
          return;
        }
        return queryClient.invalidateQueries();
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

// Long enough for a slow page to hydrate without reading again what the server
// just read, short enough for a page left open to catch up on focus.
const defaultStaleTimeMs = 30_000;

declare module "@tanstack/react-query" {
  // biome-ignore lint/style/useConsistentTypeDefinitions: Register is the library's interface, extended by declaration merging.
  interface Register {
    mutationMeta: { queries?: "remove" | "keep" };
  }
}

declare module "@tanstack/react-router" {
  // biome-ignore lint/style/useConsistentTypeDefinitions: Register is the router's interface, extended by declaration merging.
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
