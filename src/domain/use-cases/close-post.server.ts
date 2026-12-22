import * as v from "valibot";
import { addCommentSchema } from "@/domain/comments/schemas";
import { writeComment } from "@/domain/comments/service.server";
import type { ClosePost } from "@/domain/posts/schemas";
import {
  markPostClosed,
  markPostCommented,
} from "@/domain/posts/service.server";
import type { Tx } from "@/platform/db/database.server";
import type { AfterCommit } from "@/platform/db/transaction.server";
import { log } from "@/platform/logger.server";

export async function closePost(
  tx: Tx,
  afterCommit: AfterCommit,
  closerId: string,
  { postId, closingComment }: ClosePost,
) {
  await markPostCommented(tx, postId);
  const comment = await writeComment(
    tx,
    closerId,
    v.parse(addCommentSchema, { postId, body: closingComment }),
  );
  await markPostClosed(tx, postId);

  afterCommit(() =>
    log.info("posts.post_closed", { postId, commentId: comment.id }),
  );
  return comment;
}
