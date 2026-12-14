import type { ReadablePost } from "@/domain/posts/server-fns";
import { formatDate } from "@/lib/format";
import { m } from "@/paraglide/messages";

// Who wrote the post, and when it was published; a draft says it is one.
export function PostByline({
  post,
}: {
  post: Pick<ReadablePost, "authorName" | "publishedAt">;
}) {
  if (post.publishedAt === null) {
    return (
      <p className="text-muted-foreground text-sm">{m.posts_draft_notice()}</p>
    );
  }
  return (
    <p className="text-muted-foreground text-sm">
      <time dateTime={post.publishedAt.toISOString()}>
        {m.posts_byline({
          author: post.authorName,
          date: formatDate(post.publishedAt, "long"),
        })}
      </time>
    </p>
  );
}
