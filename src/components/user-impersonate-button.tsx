import { useMutation } from "@tanstack/react-query";
import { authMutations } from "@/domain/auth/mutations";
import type { AdminUser } from "@/domain/auth/server-fns";
import { m } from "@/paraglide/messages";
import { Button } from "@/ui/button";

export type UserImpersonateButtonProps = { user: AdminUser };

export function UserImpersonateButton({ user }: UserImpersonateButtonProps) {
  const impersonate = useMutation(authMutations.impersonate());
  return (
    <Button
      aria-label={m.auth_impersonate_label({ name: user.name })}
      disabled={impersonate.isPending}
      onClick={() => impersonate.mutate({ userId: user.id })}
      size="sm"
      variant="outline"
    >
      {m.auth_impersonate_button()}
    </Button>
  );
}
