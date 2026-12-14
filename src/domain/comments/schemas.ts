import * as v from "valibot";
import { commentBodyMaxLength } from "@/platform/db/schema/comments";

export { commentBodyMaxLength };

export const readCommentsSchema = v.object({
  postId: v.pipe(v.string(), v.uuid()),
});

export const addCommentSchema = v.pipe(
  v.object({
    postId: v.pipe(v.string(), v.uuid()),
    body: v.pipe(v.string(), v.nonEmpty(), v.maxLength(commentBodyMaxLength)),
  }),
  v.brand("AddComment"),
);

export const commentTargetSchema = v.pipe(
  v.object({ commentId: v.pipe(v.string(), v.uuid()) }),
  v.brand("CommentTarget"),
);

export type AddComment = v.InferOutput<typeof addCommentSchema>;
export type CommentTarget = v.InferOutput<typeof commentTargetSchema>;

export type AddCommentInput = v.InferInput<typeof addCommentSchema>;
export type CommentTargetInput = v.InferInput<typeof commentTargetSchema>;
