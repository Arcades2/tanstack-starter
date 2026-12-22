import { createFileRoute } from "@tanstack/react-router";
import { ForgotPasswordForm } from "@/components/forgot-password-form";
import { pageTitle } from "@/lib/site-config";
import { m } from "@/paraglide/messages";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/ui/card";

export const Route = createFileRoute("/_public/_auth/forgot-password")({
  head: () => ({
    meta: [{ title: pageTitle(m.auth_forgot_password_title()) }],
  }),
  component: ForgotPassword,
});

function ForgotPassword() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h1>{m.auth_forgot_password_title()}</h1>
        </CardTitle>
        <CardDescription>
          {m.auth_forgot_password_description()}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ForgotPasswordForm />
      </CardContent>
    </Card>
  );
}
