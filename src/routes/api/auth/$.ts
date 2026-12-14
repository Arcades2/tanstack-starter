import { createFileRoute } from "@tanstack/react-router";
import { auth } from "@/domain/auth/instance.server";

// better-auth's endpoints: the client's calls and the links of its emails.
export const Route = createFileRoute("/api/auth/$")({
  server: {
    handlers: {
      GET: ({ request }) => auth.handler(request),
      POST: ({ request }) => auth.handler(request),
    },
  },
});
