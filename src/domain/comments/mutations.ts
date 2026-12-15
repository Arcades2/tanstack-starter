import {
  type MutationFunctionContext,
  mutationOptions,
} from "@tanstack/react-query";
import { commentQueries } from "./queries";
import type { AddCommentInput, CommentTargetInput } from "./schemas";
import {
  addCommentFn,
  deleteAnyCommentFn,
  deleteOwnCommentFn,
} from "./server-fns";

export const addCommentKey = ["comments", "add"] as const;

export const commentMutations = {
  add: () =>
    mutationOptions({
      mutationKey: addCommentKey,
      onSettled: refreshComments,
      mutationFn: (input: AddCommentInput) => addCommentFn({ data: input }),
    }),
  deleteOwn: () =>
    mutationOptions({
      onSettled: refreshComments,
      mutationFn: (input: CommentTargetInput) =>
        deleteOwnCommentFn({ data: input }),
    }),
  deleteAny: () =>
    mutationOptions({
      onSettled: refreshComments,
      mutationFn: (input: CommentTargetInput) =>
        deleteAnyCommentFn({ data: input }),
    }),
};

function refreshComments(
  _data: unknown,
  _error: unknown,
  _variables: unknown,
  _onMutateResult: unknown,
  { client }: MutationFunctionContext,
) {
  return client.invalidateQueries({ queryKey: commentQueries.all() });
}
