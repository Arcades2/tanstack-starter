import * as v from "valibot";
import { postTitleMaxLength } from "@/platform/db/schema/posts";

// The forms read the column's length here: components never import platform/.
export { postTitleMaxLength };

// The post a reader asks for, from a URL: any string, since an id that is
// no UUID is a missing post (the reader returns null), not an invalid input.
export const readPostSchema = v.object({ postId: v.string() });

export const postContentSchema = v.object({
  title: v.pipe(v.string(), v.nonEmpty(), v.maxLength(postTitleMaxLength)),
  body: v.pipe(v.string(), v.nonEmpty()),
});

export const postTargetSchema = v.object({
  postId: v.pipe(v.string(), v.uuid()),
});

export const editPostSchema = v.object({
  ...postContentSchema.entries,
  ...postTargetSchema.entries,
});

export type PostContentInput = v.InferInput<typeof postContentSchema>;
export type PostTargetInput = v.InferInput<typeof postTargetSchema>;
export type EditPostInput = v.InferInput<typeof editPostSchema>;
