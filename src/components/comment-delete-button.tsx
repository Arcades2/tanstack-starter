import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { commentMutations } from "@/domain/comments/mutations";
import type { PostComment } from "@/domain/comments/server-fns";
import { m } from "@/paraglide/messages";
import { Button } from "@/ui/button";

export type CommentDeleteButtonProps = {
  comment: Pick<PostComment, "id" | "authorName">;
  own: boolean;
};

export function CommentDeleteButton({
  comment,
  own,
}: CommentDeleteButtonProps) {
  const deleteComment = useMutation(
    own ? commentMutations.deleteOwn() : commentMutations.deleteAny(),
  );
  return (
    <Button
      aria-label={m.comments_delete_label({ author: comment.authorName })}
      disabled={deleteComment.isPending}
      onClick={() =>
        deleteComment.mutate(
          { commentId: comment.id },
          { onSuccess: () => toast.success(m.comments_deleted()) },
        )
      }
      size="sm"
      variant="ghost"
    >
      {m.comments_delete_button()}
    </Button>
  );
}
