import { createFileRoute } from "@tanstack/react-router";
import { PostDraftEditor } from "@/components/post-editor";
import { pageTitle } from "@/lib/site-config";
import { m } from "@/paraglide/messages";

export const Route = createFileRoute("/_protected/my-posts/new")({
  head: () => ({ meta: [{ title: pageTitle(m.posts_new_title()) }] }),
  component: NewPost,
});

function NewPost() {
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-8">
      <h1 className="text-3xl font-semibold">{m.posts_new_title()}</h1>
      <PostDraftEditor />
    </main>
  );
}
