import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { signedInHome } from "@/domain/auth/constants";
import { authQueries } from "@/domain/auth/queries";

// The auth pages, in a centered column. A signed-in user has nothing to do
// here. The pages read what they offer besides the email and password
// (authQueries.methods()), loaded here.
export const Route = createFileRoute("/_public/_auth")({
  beforeLoad: async ({ context }) => {
    const session = await context.queryClient.ensureQueryData(
      authQueries.session(),
    );
    if (session) {
      throw redirect({ to: signedInHome });
    }
    await context.queryClient.ensureQueryData(authQueries.methods());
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
