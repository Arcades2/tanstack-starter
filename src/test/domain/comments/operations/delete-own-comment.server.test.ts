import * as v from "valibot";
import { describe, expect } from "vitest";
import { deleteOwnComment } from "@/domain/comments/operations/delete-own-comment.server";
import { listComments } from "@/domain/comments/reader.server";
import { commentTargetSchema } from "@/domain/comments/schemas";
import { createComment } from "@/test/comment-factory";
import { test } from "@/test/database";
import { createUser } from "@/test/user-factory";

describe("deleteOwnComment", () => {
  test("deletes the user's comment", async ({ tx }) => {
    const comment = await createComment(tx);

    await deleteOwnComment(tx, comment.authorId, target(comment.id));

    expect(await listComments(tx, comment.postId)).toEqual([]);
  });

  test("refuses another user's comment as missing", async ({ tx }) => {
    const comment = await createComment(tx);
    const other = await createUser(tx);

    await expect(
      deleteOwnComment(tx, other.id, target(comment.id)),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(await listComments(tx, comment.postId)).toHaveLength(1);
  });
});

function target(commentId: string) {
  return v.parse(commentTargetSchema, { commentId });
}
