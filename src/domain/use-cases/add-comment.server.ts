import { getComment } from "@/domain/comments/reader.server";
import type { AddComment } from "@/domain/comments/schemas";
import { writeComment } from "@/domain/comments/service.server";
import { getPostForEmail } from "@/domain/posts/reader.server";
import { markPostCommented } from "@/domain/posts/service.server";
import { renderCommentAdded } from "@/emails/comment-added";
import { getLocale } from "@/paraglide/runtime";
import type { Tx } from "@/platform/db/database.server";
import type { AfterCommit } from "@/platform/db/transaction.server";
import { log } from "@/platform/logger.server";
import { sendEmail } from "@/platform/mailer.server";
import { siteUrl } from "@/platform/site-url.server";

export async function addComment(
  tx: Tx,
  afterCommit: AfterCommit,
  commenterId: string,
  input: AddComment,
) {
  await markPostCommented(tx, input.postId);
  const { id: commentId } = await writeComment(tx, commenterId, input);
  const comment = await getComment(tx, commentId);
  const post = await getPostForEmail(tx, input.postId);
  if (comment === null || post === null) {
    throw new Error("The comment just written, or its post, cannot be read.");
  }

  afterCommit(() =>
    log.info("comments.comment_added", { postId: post.id, commentId }),
  );
  if (post.authorId !== commenterId) {
    const locale = getLocale();
    afterCommit(async () => {
      const email = await renderCommentAdded({
        commenterName: comment.authorName,
        postTitle: post.title,
        body: comment.body,
        url: siteUrl(`/posts/${post.id}`),
        locale,
      });
      await sendEmail({
        ...email,
        to: post.authorEmail,
        userId: post.authorId,
      });
    });
  }
  return comment;
}
