import { createFileRoute, Link } from "@tanstack/react-router";
import { SignInForm } from "@/components/sign-in-form";
import { signInSearchSchema } from "@/domain/auth/schemas";
import { pageTitle } from "@/lib/site-config";
import { m } from "@/paraglide/messages";
import { Card, CardContent, CardHeader, CardTitle } from "@/ui/card";

export const Route = createFileRoute("/_public/_auth/sign-in")({
  validateSearch: signInSearchSchema,
  head: () => ({ meta: [{ title: pageTitle(m.auth_sign_in_title()) }] }),
  component: SignIn,
});

function SignIn() {
  const { redirect } = Route.useSearch();
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h1>{m.auth_sign_in_title()}</h1>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        <SignInForm redirect={redirect} />
        <p className="text-muted-foreground text-sm">
          {m.auth_sign_in_no_account()}{" "}
          <Link className="text-foreground underline" to="/sign-up">
            {m.auth_sign_up_link()}
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
