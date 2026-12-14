import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { publishedPostsQueryOptions } from "@/domain/posts/api";
import { excerpt } from "@/lib/excerpt";
import { m } from "@/paraglide/messages";
import { PostByline } from "./post-byline";

// The published posts, newest first, each with its start.
export function PostList() {
  const { data: posts } = useQuery(publishedPostsQueryOptions);
  if (!posts) {
    return null;
  }
  if (posts.length === 0) {
    return <p className="text-muted-foreground">{m.posts_list_empty()}</p>;
  }
  return (
    <ul className="flex flex-col gap-8">
      {posts.map((post) => (
        <li className="flex flex-col gap-2" key={post.id}>
          <h2 className="text-xl font-semibold">
            <Link
              className="hover:underline"
              params={{ postId: post.id }}
              to="/posts/$postId"
            >
              {post.title}
            </Link>
          </h2>
          <PostByline post={post} />
          <p>{excerpt(post.body)}</p>
        </li>
      ))}
    </ul>
  );
}
