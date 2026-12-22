import type { AddComment } from "@/domain/comments/schemas";
import { AppError } from "@/lib/app-error";
import { log } from "@/platform/logger.server";
import { isSpam } from "@/platform/spam-check.server";

export async function refuseSpam({ postId, body }: AddComment) {
  const spam = await isSpam(body).catch(() => {
    log.warn("comments.spam_check_failed", { postId });
    return false;
  });
  if (spam) {
    throw new AppError("comments_error_spam");
  }
}
