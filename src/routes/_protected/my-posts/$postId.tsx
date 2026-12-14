import { createFileRoute } from "@tanstack/react-router";
import { PostEditor } from "@/components/post-editor";
import { myPostQueryOptions } from "@/domain/posts/api";
import { pageTitle } from "@/lib/site-config";
import { m } from "@/paraglide/messages";

// One of the author's posts, to rewrite. Another author's post is the 404.
export const Route = createFileRoute("/_protected/my-posts/$postId")({
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(myPostQueryOptions(params.postId)),
  head: () => ({ meta: [{ title: pageTitle(m.posts_edit_title()) }] }),
  component: EditPost,
});

function EditPost() {
  const { postId } = Route.useParams();
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-8">
      <h1 className="text-3xl font-semibold">{m.posts_edit_title()}</h1>
      <PostEditor key={postId} postId={postId} />
    </main>
  );
}
