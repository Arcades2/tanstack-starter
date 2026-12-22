import * as v from "valibot";
import { describe, expect } from "vitest";
import { deleteAnyComment } from "@/domain/comments/operations/delete-any-comment.server";
import { listComments } from "@/domain/comments/reader.server";
import { commentTargetSchema } from "@/domain/comments/schemas";
import { createComment } from "@/test/comment-factory";
import { test } from "@/test/database";

describe("deleteAnyComment", () => {
  test("deletes whoever's comment, and only that one", async ({ tx }) => {
    const comment = await createComment(tx);
    const kept = await createComment(tx, { postId: comment.postId });

    await deleteAnyComment(tx, target(comment.id));

    expect(await listComments(tx, comment.postId)).toMatchObject([
      { id: kept.id },
    ]);
  });

  test("refuses a comment already gone", async ({ tx }) => {
    await expect(
      deleteAnyComment(tx, target(noCommentId)),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});

function target(commentId: string) {
  return v.parse(commentTargetSchema, { commentId });
}

const noCommentId = "0196a3c4-1b2c-7d3e-8f40-123456789abd";
