import { queryOptions } from "@tanstack/react-query";
import { listCommentsFn } from "./server-fns";

export const commentQueries = {
  all: () => ["comments"] as const,
  list: (postId: string) =>
    queryOptions({
      queryKey: [...commentQueries.all(), "list", postId],
      queryFn: () => listCommentsFn({ data: { postId } }),
    }),
};
