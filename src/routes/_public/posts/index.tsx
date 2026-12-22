import { createFileRoute } from "@tanstack/react-router";
import { PostList } from "@/components/post-list";
import { postQueries } from "@/domain/posts/queries";
import { cachedPage } from "@/lib/cdn-cache";
import { pageTitle } from "@/lib/site-config";
import { m } from "@/paraglide/messages";

export const Route = createFileRoute("/_public/posts/")({
  loader: ({ context }) =>
    context.queryClient.query({
      ...postQueries.listPublished(),
      staleTime: "static",
    }),
  headers: cachedPage("until-edited"),
  head: () => ({ meta: [{ title: pageTitle(m.posts_list_title()) }] }),
  component: Posts,
});

function Posts() {
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-8 px-4 py-12">
      <h1 className="text-3xl font-semibold">{m.posts_list_title()}</h1>
      <PostList />
    </main>
  );
}
