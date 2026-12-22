import {
  type MutationFunctionContext,
  mutationOptions,
} from "@tanstack/react-query";
import { commentQueries } from "@/domain/comments/queries";
import { postQueries } from "./queries";
import type {
  ClosePostInput,
  EditPostInput,
  PostContentInput,
  PostTargetInput,
} from "./schemas";
import {
  closePostFn,
  deletePostFn,
  draftPostFn,
  editPostFn,
  publishPostFn,
} from "./server-fns";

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
  close: () =>
    mutationOptions({
      onSettled: refreshPostsAndComments,
      mutationFn: (input: ClosePostInput) => closePostFn({ data: input }),
    }),
  delete: () =>
    mutationOptions({
      onSettled: refreshPosts,
      mutationFn: (input: PostTargetInput) => deletePostFn({ data: input }),
    }),
};

function refreshPosts(
  _data: unknown,
  _error: unknown,
  _variables: unknown,
  _onMutateResult: unknown,
  { client }: MutationFunctionContext,
) {
  return client.invalidateQueries({ queryKey: postQueries.all() });
}

function refreshPostsAndComments(
  _data: unknown,
  _error: unknown,
  _variables: unknown,
  _onMutateResult: unknown,
  { client }: MutationFunctionContext,
) {
  return Promise.all([
    client.invalidateQueries({ queryKey: postQueries.all() }),
    client.invalidateQueries({ queryKey: commentQueries.all() }),
  ]);
}
