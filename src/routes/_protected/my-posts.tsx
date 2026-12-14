import { createFileRoute } from "@tanstack/react-router";
import { requirePagePermission } from "@/domain/auth/permissions";

export const Route = createFileRoute("/_protected/my-posts")({
  beforeLoad: ({ context }) => {
    requirePagePermission(context.session.user, { post: ["create"] });
  },
});
