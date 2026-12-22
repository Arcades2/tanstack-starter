import { createFileRoute, Link } from "@tanstack/react-router";
import * as v from "valibot";
import { ResetPasswordForm } from "@/components/reset-password-form";
import { pageTitle } from "@/lib/site-config";
import { m } from "@/paraglide/messages";
import { Card, CardContent, CardHeader, CardTitle } from "@/ui/card";

const resetPasswordSearchSchema = v.object({
  token: v.fallback(v.optional(v.pipe(v.string(), v.nonEmpty())), undefined),
});

export const Route = createFileRoute("/_public/_auth/reset-password")({
  validateSearch: resetPasswordSearchSchema,
  head: () => ({
    meta: [{ title: pageTitle(m.auth_reset_password_title()) }],
  }),
  component: ResetPassword,
});

function ResetPassword() {
  const { token } = Route.useSearch();
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h1>{m.auth_reset_password_title()}</h1>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        {token === undefined ? (
          <>
            <p className="text-muted-foreground">
              {m.auth_reset_password_invalid()}
            </p>
            <Link className="text-sm underline" to="/forgot-password">
              {m.auth_reset_password_request_again()}
            </Link>
          </>
        ) : (
          <ResetPasswordForm token={token} />
        )}
      </CardContent>
    </Card>
  );
}
