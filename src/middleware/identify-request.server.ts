import type { Session } from "@/domain/auth/instance.server";
import { setRequestUser } from "@/platform/request-context.server";

export function identifyRequest({ user, session }: Session) {
  setRequestUser({
    userId: user.id,
    impersonatorId: session.impersonatedBy ?? undefined,
  });
}
