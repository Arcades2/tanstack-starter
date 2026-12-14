import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { postMutations } from "@/domain/posts/mutations";
import type { AuthoredPost } from "@/domain/posts/server-fns";
import { m } from "@/paraglide/messages";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/ui/alert-dialog";
import { Button } from "@/ui/button";

export type PostDeleteButtonProps = {
  post: Pick<AuthoredPost, "id" | "title">;
};

// Deletes one of the author's posts, once they confirm: nothing brings it
// back.
export function PostDeleteButton({ post }: PostDeleteButtonProps) {
  const deletePost = useMutation(postMutations.delete());
  return (
    <AlertDialog>
      <AlertDialogTrigger render={<Button size="sm" variant="outline" />}>
        {m.posts_delete_button()}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{m.posts_delete_title()}</AlertDialogTitle>
          <AlertDialogDescription>
            {m.posts_delete_description({ title: post.title })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{m.posts_delete_cancel()}</AlertDialogCancel>
          <AlertDialogAction
            disabled={deletePost.isPending}
            onClick={() =>
              deletePost.mutate(
                { postId: post.id },
                {
                  onSuccess: () =>
                    toast.success(m.posts_deleted({ title: post.title })),
                },
              )
            }
            variant="destructive"
          >
            {m.posts_delete_button()}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
