import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { sessionQueryOptions, signedInHome } from "@/domain/auth/api";

// The auth pages, in a centered column. A signed-in user has nothing to do
// here.
export const Route = createFileRoute("/_public/_auth")({
  beforeLoad: async ({ context }) => {
    const session =
      await context.queryClient.ensureQueryData(sessionQueryOptions);
    if (session) {
      throw redirect({ to: signedInHome });
    }
  },
  head: () => ({ meta: [{ name: "robots", content: "noindex" }] }),
  component: AuthLayout,
});

function AuthLayout() {
  return (
    <main className="mx-auto flex max-w-sm flex-col px-4 py-12">
      <Outlet />
    </main>
  );
}
