import { createFileRoute } from "@tanstack/react-router";
import { PostEditor } from "@/components/post-editor";
import { postQueries } from "@/domain/posts/queries";
import { pageTitle } from "@/lib/site-config";
import { m } from "@/paraglide/messages";

export const Route = createFileRoute("/_protected/my-posts/$postId")({
  loader: ({ context, params }) =>
    context.queryClient.query({
      ...postQueries.getMine(params.postId),
      staleTime: "static",
    }),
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
