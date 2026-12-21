import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, useLocation } from "@tanstack/react-router";
import { hasPermission } from "@/domain/auth/permissions";
import { authQueries } from "@/domain/auth/queries";
import { postQueries } from "@/domain/posts/queries";
import { m } from "@/paraglide/messages";
import { buttonVariants } from "@/ui/button";
import { Skeleton } from "@/ui/skeleton";
import { CommentForm } from "./comment-form";
import { CommentList } from "./comment-list";
import { QueryBoundary } from "./query-boundary";

export type CommentSectionProps = { postId: string };

export function CommentSection({ postId }: CommentSectionProps) {
  const { data: post } = useSuspenseQuery(postQueries.get(postId));
  if (post.publishedAt === null) {
    return null;
  }
  return (
    <section
      aria-labelledby="comments-title"
      className="mt-12 flex flex-col gap-6"
    >
      <h2 className="text-xl font-semibold" id="comments-title">
        {m.comments_title()}
      </h2>
      <QueryBoundary fallback={<Skeleton className="h-24" />}>
        <CommentList postId={postId} />
        <CommentEntry postId={postId} />
      </QueryBoundary>
    </section>
  );
}

type CommentEntryProps = { postId: string };

function CommentEntry({ postId }: CommentEntryProps) {
  const { data: session } = useSuspenseQuery(authQueries.session());
  const { href } = useLocation();
  if (session === null) {
    return (
      <Link
        className={buttonVariants({
          variant: "outline",
          className: "self-start",
        })}
        search={{ redirect: href }}
        to="/sign-in"
      >
        {m.comments_sign_in_link()}
      </Link>
    );
  }
  return hasPermission(session.user, { comment: ["create"] }) ? (
    <CommentForm postId={postId} />
  ) : null;
}
