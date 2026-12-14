import { createFileRoute } from "@tanstack/react-router";
import { PostArticle } from "@/components/post-article";
import { postQueryOptions } from "@/domain/posts/api";
import { excerpt } from "@/lib/excerpt";
import { pageTitle } from "@/lib/site-config";

// One post: a published one for anyone, a draft for its author only. Any
// other post is the 404.
export const Route = createFileRoute("/_public/posts/$postId")({
  loader: async ({ context, params }) => {
    const post = await context.queryClient.ensureQueryData(
      postQueryOptions(params.postId),
    );
    return { title: post.title, description: excerpt(post.body) };
  },
  head: ({ loaderData }) =>
    loaderData
      ? {
          meta: [
            { title: pageTitle(loaderData.title) },
            { name: "description", content: loaderData.description },
            { property: "og:type", content: "article" },
            { property: "og:title", content: loaderData.title },
            { property: "og:description", content: loaderData.description },
          ],
        }
      : {},
  component: Post,
});

function Post() {
  const { postId } = Route.useParams();
  return (
    <main className="mx-auto max-w-3xl px-4 py-12">
      <PostArticle postId={postId} />
    </main>
  );
}
