import { createFileRoute } from "@tanstack/react-router";
import { SignOutButton } from "@/components/sign-out-button";
import { pageTitle } from "@/lib/site-config";
import { m } from "@/paraglide/messages";

// Where a user lands once signed in.
export const Route = createFileRoute("/_protected/home")({
  head: () => ({ meta: [{ title: pageTitle(m.ui_home_title()) }] }),
  component: Home,
});

function Home() {
  const { session } = Route.useRouteContext();
  return (
    <main className="mx-auto flex max-w-5xl flex-col items-start gap-4 px-4 py-12">
      <h1 className="text-3xl font-semibold">{m.ui_home_title()}</h1>
      <p className="text-muted-foreground">
        {m.ui_home_signed_in_as({ name: session.user.name })}
      </p>
      <SignOutButton />
    </main>
  );
}
