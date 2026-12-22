import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { authMutations } from "@/domain/auth/mutations";
import { m } from "@/paraglide/messages";
import { Button } from "@/ui/button";

export function SignOutEverywhereButton() {
  const navigate = useNavigate();
  const revokeSessions = useMutation(authMutations.revokeSessions());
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
