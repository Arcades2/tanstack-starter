import { and, eq, isNotNull, isNull, sql } from "drizzle-orm";
import * as v from "valibot";
import { addCommentSchema } from "@/domain/comments/schemas";
import { writeComment } from "@/domain/comments/write-comment.server";
import { orNotFound } from "@/lib/or-not-found";
import type { Tx } from "@/platform/db/database.server";
import { post } from "@/platform/db/schema/posts";
import type { AfterCommit } from "@/platform/db/transaction.server";
import { log } from "@/platform/logger.server";
import type { ClosePost } from "./schemas";

export async function closePost(
  tx: Tx,
  afterCommit: AfterCommit,
  closerId: string,
  { postId, closingComment }: ClosePost,
) {
  const comment = await writeComment(
    tx,
    closerId,
    v.parse(addCommentSchema, { postId, body: closingComment }),
  );
  const [closed] = await tx
    .update(post)
    .set({ closedAt: sql`now()`, updatedAt: sql`${post.updatedAt}` })
    .where(
      and(
        eq(post.id, postId),
        isNotNull(post.publishedAt),
        isNull(post.closedAt),
      ),
    )
    .returning({ id: post.id });
  orNotFound(closed);

  afterCommit(() =>
    log.info("posts.post_closed", { postId, commentId: comment.id }),
  );
  return comment;
}
