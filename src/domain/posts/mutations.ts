import { mutationOptions } from "@tanstack/react-query";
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
      mutationFn: (input: PostContentInput) => draftPostFn({ data: input }),
    }),
  edit: () =>
    mutationOptions({
      mutationFn: (input: EditPostInput) => editPostFn({ data: input }),
    }),
  publish: () =>
    mutationOptions({
      mutationFn: (input: PostTargetInput) => publishPostFn({ data: input }),
    }),
  close: () =>
    mutationOptions({
      mutationFn: (input: ClosePostInput) => closePostFn({ data: input }),
    }),
  delete: () =>
    mutationOptions({
      mutationFn: (input: PostTargetInput) => deletePostFn({ data: input }),
    }),
};
