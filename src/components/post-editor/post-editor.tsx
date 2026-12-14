import { useMutation, useSuspenseQuery } from "@tanstack/react-query";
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
      onSubmit={async (content) => {
        await draft.mutateAsync(content);
        await navigate({ to: "/my-posts" });
      }}
      submitLabel={m.posts_draft_submit()}
    />
  );
}

export type PostEditorProps = { postId: string };

// Rewrites one of the author's posts, and stays on it.
export function PostEditor({ postId }: PostEditorProps) {
  const { data: post } = useSuspenseQuery(postQueries.getMine(postId));
  const edit = useMutation(postMutations.edit());
  return (
    <PostForm
      initial={{ title: post.title, body: post.body }}
      onSubmit={async (content) => {
        await edit.mutateAsync({ ...content, postId });
        toast.success(m.posts_saved());
      }}
      submitLabel={m.posts_edit_submit()}
    />
  );
}
