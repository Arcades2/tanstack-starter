import { mutationOptions } from "@tanstack/react-query";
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
      mutationFn: (input: AddCommentInput) => addCommentFn({ data: input }),
    }),
  deleteOwn: () =>
    mutationOptions({
      mutationFn: (input: CommentTargetInput) =>
        deleteOwnCommentFn({ data: input }),
    }),
  deleteAny: () =>
    mutationOptions({
      mutationFn: (input: CommentTargetInput) =>
        deleteAnyCommentFn({ data: input }),
    }),
};
