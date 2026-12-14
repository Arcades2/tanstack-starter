import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { revokeSessionsMutationOptions } from "@/domain/auth/api";
import { m } from "@/paraglide/messages";
import { Button } from "@/ui/button";

// Revokes every session of the user, this one included, then shows the
// sign-in page.
export function SignOutEverywhereButton() {
  const navigate = useNavigate();
  const revokeSessions = useMutation(revokeSessionsMutationOptions);
  return (
    <Button
      disabled={revokeSessions.isPending}
      onClick={() =>
        revokeSessions.mutate(undefined, {
          onSuccess: () => navigate({ to: "/sign-in" }),
        })
      }
      variant="destructive"
    >
      {m.auth_sessions_revoke_button()}
    </Button>
  );
}
