import { createFileRoute } from "@tanstack/react-router";
import { CommentSection } from "@/components/comment-section";
import { PostArticle } from "@/components/post-article";
import { authQueries } from "@/domain/auth/queries";
import { commentQueries } from "@/domain/comments/queries";
import { postQueries } from "@/domain/posts/queries";
import { excerpt } from "@/lib/excerpt";
import { pageTitle } from "@/lib/site-config";

export const Route = createFileRoute("/_public/posts/$postId")({
  loader: async ({ context, params }) => {
    const { queryClient } = context;
    void queryClient
      .query(commentQueries.list(params.postId))
      .catch(() => undefined);
    void queryClient.query(authQueries.session()).catch(() => undefined);
    const post = await queryClient.query({
      ...postQueries.get(params.postId),
      staleTime: "static",
    });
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
      <CommentSection postId={postId} />
    </main>
  );
}
