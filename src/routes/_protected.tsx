import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { sessionQueryOptions } from "@/domain/auth/api";

// Pages for signed-in users only. The guard is a convenience: it sends a
// visitor to sign in, then back. Server functions check the session
// themselves (authMiddleware).
export const Route = createFileRoute("/_protected")({
  beforeLoad: async ({ context, location }) => {
    const session =
      await context.queryClient.ensureQueryData(sessionQueryOptions);
    if (!session) {
      throw redirect({
        to: "/sign-in",
        search: { redirect: location.href },
      });
    }
    return { session };
  },
  head: () => ({ meta: [{ name: "robots", content: "noindex" }] }),
  component: Outlet,
});
