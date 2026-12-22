import { describe, expect } from "vitest";
import { listComments } from "@/domain/comments/reader.server";
import { createComment } from "@/test/comment-factory";
import { test } from "@/test/database";
import { createUser } from "@/test/user-factory";

describe("listComments", () => {
  test("lists the post's comments, oldest first, with who wrote them", async ({
    tx,
  }) => {
    const commenter = await createUser(tx, { name: "Charles Babbage" });
    const newer = await createComment(tx, {
      authorId: commenter.id,
      createdAt: new Date("2026-02-01T10:00:00Z"),
    });
    const older = await createComment(tx, {
      postId: newer.postId,
      authorId: commenter.id,
      createdAt: new Date("2026-01-01T10:00:00Z"),
    });
    await createComment(tx);

    const comments = await listComments(tx, newer.postId);

    expect(comments.map((comment) => comment.id)).toEqual([older.id, newer.id]);
    expect(comments[0]).toMatchObject({ authorName: "Charles Babbage" });
  });
});
