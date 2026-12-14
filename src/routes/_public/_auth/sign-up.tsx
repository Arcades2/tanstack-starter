import { createFileRoute, Link } from "@tanstack/react-router";
import { SignUpForm } from "@/components/sign-up-form";
import { pageTitle } from "@/lib/site-config";
import { m } from "@/paraglide/messages";
import { Card, CardContent, CardHeader, CardTitle } from "@/ui/card";

export const Route = createFileRoute("/_public/_auth/sign-up")({
  head: () => ({ meta: [{ title: pageTitle(m.auth_sign_up_title()) }] }),
  component: SignUp,
});

function SignUp() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h1>{m.auth_sign_up_title()}</h1>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        <SignUpForm />
        <p className="text-muted-foreground text-sm">
          {m.auth_sign_up_has_account()}{" "}
          <Link className="text-foreground underline" to="/sign-in">
            {m.auth_sign_in_link()}
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
