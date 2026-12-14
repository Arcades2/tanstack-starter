import { createFileRoute } from "@tanstack/react-router";
import { pageTitle } from "@/lib/site-config";
import { m } from "@/paraglide/messages";
import { Card, CardContent, CardHeader, CardTitle } from "@/ui/card";

// After sign-up: the account waits for its address to be verified.
export const Route = createFileRoute("/_public/_auth/check-email")({
  head: () => ({ meta: [{ title: pageTitle(m.auth_check_email_title()) }] }),
  component: CheckEmail,
});

function CheckEmail() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h1>{m.auth_check_email_title()}</h1>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground">{m.auth_check_email_body()}</p>
      </CardContent>
    </Card>
  );
}
