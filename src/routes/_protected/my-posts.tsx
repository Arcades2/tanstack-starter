import { createFileRoute } from "@tanstack/react-router";
import { requirePagePermission } from "@/domain/auth/permissions";

// Where an author writes: refused, with a 403, to a user who may not write
// posts.
export const Route = createFileRoute("/_protected/my-posts")({
  beforeLoad: ({ context }) => {
    requirePagePermission(context.session.user, { post: ["create"] });
  },
});
