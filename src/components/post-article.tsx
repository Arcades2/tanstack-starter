import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { postQueries } from "@/domain/posts/queries";
import { m } from "@/paraglide/messages";
import { PostByline } from "./post-byline";

export type PostArticleProps = { postId: string };

// One post, in full. Its paragraphs are the blocks of its text separated by
// a blank line.
export function PostArticle({ postId }: PostArticleProps) {
  const { data: post } = useSuspenseQuery(postQueries.get(postId));
  return (
    <article className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <Link
          className="text-muted-foreground text-sm hover:underline"
          to="/posts"
        >
          {m.posts_all_link()}
        </Link>
        <h1 className="text-3xl font-semibold">{post.title}</h1>
        <PostByline post={post} />
      </header>
      {post.body.split(/\n\s*\n/).map((paragraph, index) => (
        // The text has no ids of its own, and a post's paragraphs keep their
        // order while it is shown.
        // biome-ignore lint/suspicious/noArrayIndexKey: see above.
        <p className="whitespace-pre-line" key={index}>
          {paragraph}
        </p>
      ))}
    </article>
  );
}
