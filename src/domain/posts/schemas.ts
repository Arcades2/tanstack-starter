import * as v from "valibot";
import { postTitleMaxLength } from "@/platform/db/schema/posts";

// The forms read the column's length here: components never import platform/.
export { postTitleMaxLength };

// The post a reader asks for, from a URL: any string, since an id that is
// no UUID is a missing post (the reader returns null), not an invalid input.
export const readPostSchema = v.object({ postId: v.string() });

// What a service takes is branded: only the output of its schema, through
// `validate` or `v.parse`, type-checks as its input.
export const postContentSchema = v.pipe(
  v.object({
    title: v.pipe(v.string(), v.nonEmpty(), v.maxLength(postTitleMaxLength)),
    body: v.pipe(v.string(), v.nonEmpty()),
  }),
  v.brand("PostContent"),
);

export const postTargetSchema = v.pipe(
  v.object({ postId: v.pipe(v.string(), v.uuid()) }),
  v.brand("PostTarget"),
);

export const editPostSchema = v.pipe(
  v.object({
    ...postContentSchema.pipe[0].entries,
    ...postTargetSchema.pipe[0].entries,
  }),
  v.brand("EditPost"),
);

export type PostContent = v.InferOutput<typeof postContentSchema>;
export type PostTarget = v.InferOutput<typeof postTargetSchema>;
export type EditPost = v.InferOutput<typeof editPostSchema>;

export type PostContentInput = v.InferInput<typeof postContentSchema>;
export type PostTargetInput = v.InferInput<typeof postTargetSchema>;
export type EditPostInput = v.InferInput<typeof editPostSchema>;
