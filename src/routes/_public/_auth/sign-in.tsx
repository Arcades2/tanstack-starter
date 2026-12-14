import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import * as v from "valibot";
import { GoogleSignIn } from "@/components/google-sign-in";
import { SignInForm } from "@/components/sign-in-form";
import { signedInHome } from "@/domain/auth/constants";
import { googleSignInErrorMessage } from "@/domain/auth/errors";
import { authQueries } from "@/domain/auth/queries";
import { pageTitle } from "@/lib/site-config";
import { m } from "@/paraglide/messages";
import { Card, CardContent, CardHeader, CardTitle } from "@/ui/card";

// The page to return to after signing in: a path of this app only, never
// another site ("//evil.test", "/\evil.test"). Anything else is dropped.
const signInSearchSchema = v.object({
  redirect: v.fallback(
    v.optional(v.pipe(v.string(), v.regex(/^\/(?![/\\])/))),
    undefined,
  ),
  // Why Google sent the user back here instead of signing them in.
  error: v.fallback(v.optional(v.string()), undefined),
});

export const Route = createFileRoute("/_public/_auth/sign-in")({
  validateSearch: signInSearchSchema,
  head: () => ({ meta: [{ title: pageTitle(m.auth_sign_in_title()) }] }),
  component: SignIn,
});

function SignIn() {
  const { redirect, error } = Route.useSearch();
  const { data: authMethods } = useSuspenseQuery(authQueries.methods());
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h1>{m.auth_sign_in_title()}</h1>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        {error !== undefined && (
          <p className="text-destructive text-sm" role="alert">
            {googleSignInErrorMessage(error)}
          </p>
        )}
        {authMethods.google ? (
          <GoogleSignIn callbackURL={redirect ?? signedInHome} />
        ) : null}
        <SignInForm redirect={redirect} />
        <Link className="text-sm underline" to="/forgot-password">
          {m.auth_forgot_password_link()}
        </Link>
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
