import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { authQueries } from "@/domain/auth/queries";
import { readSidebarOpen } from "@/lib/sidebar-cookie";

// Pages for signed-in users only, in the AppShell. The guard is a
// convenience: it sends a visitor to sign in, then back. Server functions
// check the session themselves (authMiddleware).
export const Route = createFileRoute("/_protected")({
  beforeLoad: async ({ context, location }) => {
    const session = await context.queryClient.ensureQueryData(
      authQueries.session(),
    );
    if (!session) {
      throw redirect({
        to: "/sign-in",
        search: { redirect: location.href },
      });
    }
    return { session };
  },
  loader: () => ({ sidebarOpen: readSidebarOpen() }),
  head: () => ({ meta: [{ name: "robots", content: "noindex" }] }),
  component: ProtectedLayout,
});

function ProtectedLayout() {
  const { sidebarOpen } = Route.useLoaderData();
  return (
    <AppShell sidebarOpen={sidebarOpen}>
      <Outlet />
    </AppShell>
  );
}
