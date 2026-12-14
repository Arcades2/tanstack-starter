import { createMiddleware } from "@tanstack/react-start";
import { getRequestHeaders } from "@tanstack/react-start/server";
import { auth } from "@/domain/auth/instance.server";
import { AppError } from "@/lib/app-error";
import { setRequestUser } from "@/platform/request-context.server";

// Puts the signed-in user's session in the context, and their id in every
// log line of the request. Refuses an anonymous call with UNAUTHENTICATED:
// list it on every server function that needs a user.
export const authMiddleware = createMiddleware({ type: "function" }).server(
  async ({ next }) => {
    const session = await auth.api.getSession({
      headers: getRequestHeaders(),
    });
    if (!session) {
      throw new AppError("UNAUTHENTICATED");
    }
    setRequestUser({ userId: session.user.id });
    return next({ context: { session } });
  },
);
