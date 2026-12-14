import {
  type MutationFunctionContext,
  mutationOptions,
} from "@tanstack/react-query";
import { postQueries } from "./queries";
import type {
  EditPostInput,
  PostContentInput,
  PostTargetInput,
} from "./schemas";
import {
  deletePostFn,
  draftPostFn,
  editPostFn,
  publishPostFn,
} from "./server-fns";

// Every write of the feature. Each refreshes every read of posts.
export const postMutations = {
  draft: () =>
    mutationOptions({
      onSettled: refreshPosts,
      mutationFn: (input: PostContentInput) => draftPostFn({ data: input }),
    }),
  edit: () =>
    mutationOptions({
      onSettled: refreshPosts,
      mutationFn: (input: EditPostInput) => editPostFn({ data: input }),
    }),
  publish: () =>
    mutationOptions({
      onSettled: refreshPosts,
      mutationFn: (input: PostTargetInput) => publishPostFn({ data: input }),
    }),
  delete: () =>
    mutationOptions({
      onSettled: refreshPosts,
      mutationFn: (input: PostTargetInput) => deletePostFn({ data: input }),
    }),
};

// Every page that shows posts reads them again.
function refreshPosts(
  _data: unknown,
  _error: unknown,
  _variables: unknown,
  _onMutateResult: unknown,
  { client }: MutationFunctionContext,
) {
  return client.invalidateQueries({ queryKey: postQueries.all() });
}
