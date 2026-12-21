import { useMutation, useSuspenseQuery } from "@tanstack/react-query";
import { authMutations } from "@/domain/auth/mutations";
import { authQueries } from "@/domain/auth/queries";
import { m } from "@/paraglide/messages";
import { Button } from "@/ui/button";

export function ImpersonationBanner() {
  const { data: session } = useSuspenseQuery(authQueries.session());
  const stopImpersonating = useMutation(authMutations.stopImpersonating());
  if (!session?.session.impersonatedBy) {
    return null;
  }
  return (
    <div
      className="bg-primary text-primary-foreground sticky top-0 z-10 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 px-4 py-2 text-sm"
      role="status"
    >
      <span>{m.auth_impersonation_banner({ name: session.user.name })}</span>
      <Button
        disabled={stopImpersonating.isPending}
        onClick={() => stopImpersonating.mutate()}
        size="sm"
        variant="secondary"
      >
        {m.auth_impersonation_stop_button()}
      </Button>
    </div>
  );
}
