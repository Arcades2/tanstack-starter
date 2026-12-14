import { createFileRoute } from "@tanstack/react-router";
import { auth } from "@/domain/auth/instance.server";

export const Route = createFileRoute("/api/auth/$")({
  server: {
    handlers: {
      GET: ({ request }) => auth.handler(request),
      POST: ({ request }) => auth.handler(request),
    },
  },
});
