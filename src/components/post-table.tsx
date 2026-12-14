import { useMutation, useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { postMutations } from "@/domain/posts/mutations";
import { postQueries } from "@/domain/posts/queries";
import type { AuthoredPost } from "@/domain/posts/server-fns";
import { formatDate } from "@/lib/format";
import { m } from "@/paraglide/messages";
import { Button, buttonVariants } from "@/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/ui/table";
import { PostDeleteButton } from "./post-delete-button";

// The signed-in author's posts, newest first, each with what the author can
// do with it.
export function PostTable() {
  const { data: posts } = useSuspenseQuery(postQueries.listMine());
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{m.posts_column_title()}</TableHead>
          <TableHead>{m.posts_column_status()}</TableHead>
          <TableHead>{m.posts_column_actions()}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {posts.length === 0 ? (
          <TableRow>
            <TableCell className="text-muted-foreground" colSpan={3}>
              {m.posts_mine_empty()}
            </TableCell>
          </TableRow>
        ) : (
          posts.map((post) => <PostRow key={post.id} post={post} />)
        )}
      </TableBody>
    </Table>
  );
}
type PostRowProps = { post: AuthoredPost };

function PostRow({ post }: PostRowProps) {
  const publish = useMutation(postMutations.publish());
  return (
    <TableRow>
      <TableCell className="font-medium">{post.title}</TableCell>
      <TableCell className="text-muted-foreground">
        {post.publishedAt === null
          ? m.posts_status_draft()
          : m.posts_status_published({
              date: formatDate(post.publishedAt, "short"),
            })}
      </TableCell>
      <TableCell>
        <div className="flex flex-wrap gap-2">
          <Link
            className={buttonVariants({ size: "sm", variant: "ghost" })}
            params={{ postId: post.id }}
            to="/posts/$postId"
          >
            {m.posts_view_link()}
          </Link>
          <Link
            className={buttonVariants({ size: "sm", variant: "ghost" })}
            params={{ postId: post.id }}
            to="/my-posts/$postId"
          >
            {m.posts_edit_link()}
          </Link>
          {post.publishedAt === null ? (
            <Button
              disabled={publish.isPending}
              onClick={() =>
                publish.mutate(
                  { postId: post.id },
                  {
                    onSuccess: () =>
                      toast.success(m.posts_published({ title: post.title })),
                  },
                )
              }
              size="sm"
            >
              {m.posts_publish_button()}
            </Button>
          ) : null}
          <PostDeleteButton post={post} />
        </div>
      </TableCell>
    </TableRow>
  );
}
