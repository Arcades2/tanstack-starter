import { queryOptions } from "@tanstack/react-query";
import {
  getMyPostFn,
  getPostFn,
  listMyPostsFn,
  listPublishedPostsFn,
} from "./server-fns";

// Every read of the feature. Each key starts with `all()`: a mutation
// refreshes them all.
export const postQueries = {
  all: () => ["posts"] as const,
  listPublished: () =>
    queryOptions({
      queryKey: [...postQueries.all(), "published"],
      queryFn: () => listPublishedPostsFn(),
    }),
  get: (postId: string) =>
    queryOptions({
      queryKey: [...postQueries.all(), "post", postId],
      queryFn: () => getPostFn({ data: { postId } }),
    }),
  listMine: () =>
    queryOptions({
      queryKey: [...postQueries.all(), "mine"],
      queryFn: () => listMyPostsFn(),
    }),
  getMine: (postId: string) =>
    queryOptions({
      queryKey: [...postQueries.all(), "mine", postId],
      queryFn: () => getMyPostFn({ data: { postId } }),
    }),
};
