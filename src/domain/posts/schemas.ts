import * as v from "valibot";
import { commentBodyMaxLength as closingCommentMaxLength } from "@/platform/db/schema/comments";
import { postTitleMaxLength } from "@/platform/db/schema/posts";

export { closingCommentMaxLength, postTitleMaxLength };

export const readPostSchema = v.object({ postId: v.string() });

export const postContentSchema = v.pipe(
  v.object(postContentEntries()),
  v.brand("PostContent"),
);

export const postTargetSchema = v.pipe(
  v.object(postTargetEntries()),
  v.brand("PostTarget"),
);

export const editPostSchema = v.pipe(
  v.object({ ...postContentEntries(), ...postTargetEntries() }),
  v.brand("EditPost"),
);

export const closePostSchema = v.pipe(
  v.object({
    ...postTargetEntries(),
    closingComment: v.pipe(
      v.string(),
      v.nonEmpty(),
      v.maxLength(closingCommentMaxLength),
    ),
  }),
  v.brand("ClosePost"),
);

export type PostContent = v.InferOutput<typeof postContentSchema>;
export type PostTarget = v.InferOutput<typeof postTargetSchema>;
export type EditPost = v.InferOutput<typeof editPostSchema>;
export type ClosePost = v.InferOutput<typeof closePostSchema>;

export type PostContentInput = v.InferInput<typeof postContentSchema>;
export type PostTargetInput = v.InferInput<typeof postTargetSchema>;
export type EditPostInput = v.InferInput<typeof editPostSchema>;
export type ClosePostInput = v.InferInput<typeof closePostSchema>;

function postContentEntries() {
  return {
    title: v.pipe(v.string(), v.nonEmpty(), v.maxLength(postTitleMaxLength)),
    body: v.pipe(v.string(), v.nonEmpty()),
  };
}

function postTargetEntries() {
  return { postId: v.pipe(v.string(), v.uuid()) };
}
