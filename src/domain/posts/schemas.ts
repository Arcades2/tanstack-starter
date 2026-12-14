import * as v from "valibot";
import { postTitleMaxLength } from "@/platform/db/schema/posts";

// The forms read the column's length here: components never import platform/.
export { postTitleMaxLength };

// The post a reader asks for, from a URL: any string, since an id that is
// no UUID is a missing post (the reader returns null), not an invalid input.
export const readPostSchema = v.object({ postId: v.string() });

// What a service takes is branded: only the output of its schema, through
// `validate` or `v.parse`, type-checks as its input.

// A post's title and text, as draftPost writes them.
export const postContentSchema = v.pipe(
  v.object(postContentEntries()),
  v.brand("PostContent"),
);

// The post a write targets: one the user wrote, or the write finds none.
export const postTargetSchema = v.pipe(
  v.object(postTargetEntries()),
  v.brand("PostTarget"),
);

// The post editPost rewrites, with its new title and text.
export const editPostSchema = v.pipe(
  v.object({ ...postContentEntries(), ...postTargetEntries() }),
  v.brand("EditPost"),
);

// What the services take: validated, branded.
export type PostContent = v.InferOutput<typeof postContentSchema>;
export type PostTarget = v.InferOutput<typeof postTargetSchema>;
export type EditPost = v.InferOutput<typeof editPostSchema>;

// What postMutations take: the plain values the server functions validate.
export type PostContentInput = v.InferInput<typeof postContentSchema>;
export type PostTargetInput = v.InferInput<typeof postTargetSchema>;
export type EditPostInput = v.InferInput<typeof editPostSchema>;

function postContentEntries() {
  return {
    title: v.pipe(v.string(), v.nonEmpty(), v.maxLength(postTitleMaxLength)),
    body: v.pipe(v.string(), v.nonEmpty()),
  };
}

function postTargetEntries() {
  return { postId: v.pipe(v.string(), v.uuid()) };
}
