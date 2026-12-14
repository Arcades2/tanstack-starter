import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { signedInHome } from "@/domain/auth/constants";
import { authQueries } from "@/domain/auth/queries";

export const Route = createFileRoute("/_public/_auth")({
  beforeLoad: async ({ context }) => {
    const session = await context.queryClient.query({
      ...authQueries.session(),
      staleTime: "static",
    });
    if (session) {
      throw redirect({ to: signedInHome });
    }
    await context.queryClient.query({
      ...authQueries.methods(),
      staleTime: "static",
    });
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
