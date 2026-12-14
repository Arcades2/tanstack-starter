import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { signOutMutationOptions } from "@/domain/auth/api";
import { m } from "@/paraglide/messages";
import { Button } from "@/ui/button";

export function SignOutButton() {
  const navigate = useNavigate();
  const signOut = useMutation(signOutMutationOptions);
  return (
    <Button
      disabled={signOut.isPending}
      onClick={() =>
        signOut.mutate(undefined, { onSuccess: () => navigate({ to: "/" }) })
      }
      variant="outline"
    >
      {m.auth_sign_out_button()}
    </Button>
  );
}
