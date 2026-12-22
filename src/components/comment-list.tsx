import { useMutationState, useSuspenseQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { hasPermission } from "@/domain/auth/permissions";
import { authQueries } from "@/domain/auth/queries";
import { addCommentKey } from "@/domain/comments/mutations";
import { commentQueries } from "@/domain/comments/queries";
import type { AddCommentInput } from "@/domain/comments/schemas";
import { formatDate } from "@/lib/format";
import { m } from "@/paraglide/messages";
import { CommentDeleteButton } from "./comment-delete-button";

export type CommentListProps = { postId: string };

export function CommentList({ postId }: CommentListProps) {
  const { data: comments } = useSuspenseQuery(commentQueries.list(postId));
  const { data: session } = useSuspenseQuery(authQueries.session());
  const pending = usePendingComments(postId).filter(
    ({ body }) =>
      !comments.some(
        (comment) =>
          comment.authorId === session?.user.id && comment.body === body,
      ),
  );
  if (comments.length === 0 && pending.length === 0) {
    return <p className="text-muted-foreground">{m.comments_empty()}</p>;
  }
  const deletesAny =
    session !== null &&
    hasPermission(session.user, { comment: ["delete-any"] });
  return (
    <ul className="flex flex-col gap-6">
      {comments.map((comment) => {
        const own = comment.authorId === session?.user.id;
        return (
          <li className="flex flex-col gap-1" key={comment.id}>
            <CommentHeader author={comment.authorName}>
              <time dateTime={comment.createdAt.toISOString()}>
                {formatDate(comment.createdAt, "long")}
              </time>
              {own || deletesAny ? (
                <CommentDeleteButton comment={comment} own={own} />
              ) : null}
            </CommentHeader>
            <p className="whitespace-pre-line">{comment.body}</p>
          </li>
        );
      })}
      {pending.map(({ body, submittedAt }) => (
        <li className="flex flex-col gap-1 opacity-60" key={submittedAt}>
          <CommentHeader author={session?.user.name ?? ""}>
            {m.comments_pending()}
          </CommentHeader>
          <p className="whitespace-pre-line">{body}</p>
        </li>
      ))}
    </ul>
  );
}

type CommentHeaderProps = { author: string; children: ReactNode };

function CommentHeader({ author, children }: CommentHeaderProps) {
  return (
    <div className="text-muted-foreground flex items-center gap-2 text-sm">
      <span className="text-foreground font-medium">{author}</span>
      {children}
    </div>
  );
}

function usePendingComments(postId: string) {
  return useMutationState({
    filters: { mutationKey: addCommentKey, status: "pending" },
    select: ({ state }) => ({
      ...(state.variables as AddCommentInput),
      submittedAt: state.submittedAt,
    }),
  }).filter((comment) => comment.postId === postId);
}
