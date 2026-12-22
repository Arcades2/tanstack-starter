import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, useLocation } from "@tanstack/react-router";
import { hasPermission } from "@/domain/auth/permissions";
import { authQueries } from "@/domain/auth/queries";
import { postQueries } from "@/domain/posts/queries";
import type { ReadablePost } from "@/domain/posts/server-fns";
import { formatDate } from "@/lib/format";
import { m } from "@/paraglide/messages";
import { buttonVariants } from "@/ui/button";
import { Skeleton } from "@/ui/skeleton";
import { CommentForm } from "./comment-form";
import { CommentList } from "./comment-list";
import { PostCloseButton } from "./post-close-button";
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
        <CommentEntry post={post} />
      </QueryBoundary>
    </section>
  );
}

type CommentEntryProps = { post: ReadablePost };

function CommentEntry({ post }: CommentEntryProps) {
  const { data: session } = useSuspenseQuery(authQueries.session());
  const { href } = useLocation();
  const closed = post.closedAt !== null;
  return (
    <>
      {post.closedAt === null ? null : (
        <p className="text-muted-foreground">
          {m.posts_closed_notice({ date: formatDate(post.closedAt, "long") })}
        </p>
      )}
      {session === null && !closed ? (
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
      ) : null}
      {session && hasPermission(session.user, { comment: ["create"] }) ? (
        <CommentForm closed={closed} postId={post.id} />
      ) : null}
      {session && hasPermission(session.user, { post: ["close"] }) ? (
        <PostCloseButton closed={closed} post={post} />
      ) : null}
    </>
  );
}
