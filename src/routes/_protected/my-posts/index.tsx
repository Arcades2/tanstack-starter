import { createFileRoute, Link } from "@tanstack/react-router";
import { PostTable } from "@/components/post-table";
import { myPostsQueryOptions } from "@/domain/posts/api";
import { pageTitle } from "@/lib/site-config";
import { m } from "@/paraglide/messages";
import { buttonVariants } from "@/ui/button";

// The author's posts, drafts included, to edit, publish or delete.
export const Route = createFileRoute("/_protected/my-posts/")({
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(myPostsQueryOptions),
  head: () => ({ meta: [{ title: pageTitle(m.posts_mine_title()) }] }),
  component: MyPosts,
});

function MyPosts() {
  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-semibold">{m.posts_mine_title()}</h1>
          <p className="text-muted-foreground">{m.posts_mine_description()}</p>
        </div>
        <Link className={buttonVariants()} to="/my-posts/new">
          {m.posts_new_link()}
        </Link>
      </div>
      <PostTable />
    </main>
  );
}
