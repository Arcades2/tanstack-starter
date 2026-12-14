import { useMutation, useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { postMutations } from "@/domain/posts/mutations";
import { postQueries } from "@/domain/posts/queries";
import { m } from "@/paraglide/messages";
import { PostForm } from "./post-form";

const emptyPost = { title: "", body: "" };

// Writes a new draft, then lists the author's posts, where it shows.
export function PostDraftEditor() {
  const navigate = useNavigate();
  const draft = useMutation(postMutations.draft());
  return (
    <PostForm
      initial={emptyPost}
      onSubmit={(content) =>
        draft.mutate(content, {
          onSuccess: () => navigate({ to: "/my-posts" }),
        })
      }
      pending={draft.isPending}
      submitLabel={m.posts_draft_submit()}
    />
  );
}

// Rewrites one of the author's posts, and stays on it.
export function PostEditor({ postId }: { postId: string }) {
  const { data: post } = useQuery(postQueries.getMine(postId));
  const edit = useMutation(postMutations.edit());
  if (!post) {
    return null;
  }
  return (
    <PostForm
      initial={{ title: post.title, body: post.body }}
      onSubmit={(content) =>
        edit.mutate(
          { ...content, postId },
          { onSuccess: () => toast.success(m.posts_saved()) },
        )
      }
      pending={edit.isPending}
      submitLabel={m.posts_edit_submit()}
    />
  );
}
