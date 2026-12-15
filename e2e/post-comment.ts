import { createComment } from "@/test/comment-factory";
import { inE2eTransaction } from "./database";

export function createPostComment(comment: {
  postId: string;
  authorId: string;
  body: string;
}) {
  return inE2eTransaction((tx) => createComment(tx, comment));
}
