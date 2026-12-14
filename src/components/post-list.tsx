import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { publishedPostsQueryOptions } from "@/domain/posts/api";
import { excerpt } from "@/lib/excerpt";
import { m } from "@/paraglide/messages";
import { PostByline } from "./post-byline";

// The published posts, newest first, each with its start.
export function PostList() {
  const { data: posts } = useQuery(publishedPostsQueryOptions);

  // abcence de data à améliorer. Soit gérer les loadings state soit d'utiliser useSuspenceQuery. Vu notre gestion du preload au niveau des pages, on peut partir sur useSuspenceQuery par défaut j'ai l'impression. Le truc que j'aime moins avec useSuspenseQuery est la gestion des erreurs. Si on ne met pas d' error boundary autour, ça va remonter aux boundary de la page et ce n'est jamais bien de casser toute la page juste parce que un component qu'elle contient ne marche pas. A discuter de tout ça peut-être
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
