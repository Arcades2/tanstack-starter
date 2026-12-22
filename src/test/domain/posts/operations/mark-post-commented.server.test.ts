import { describe, expect } from "vitest";
import { markPostCommented } from "@/domain/posts/operations/mark-post-commented.server";
import { getAuthoredPost } from "@/domain/posts/reader.server";
import { test } from "@/test/database";
import { createPost } from "@/test/post-factory";

describe("markPostCommented", () => {
  test("dates the last comment, and keeps the date of the last edit", async ({
    tx,
  }) => {
    const updatedAt = new Date("2026-01-01T10:00:00Z");
    const post = await createPost(tx, { publishedAt: new Date(), updatedAt });

    await markPostCommented(tx, post.id);

    expect(await getAuthoredPost(tx, post.id, post.authorId)).toMatchObject({
      lastCommentedAt: expect.any(Date),
      updatedAt,
    });
  });

  test("refuses a draft as missing", async ({ tx }) => {
    const draft = await createPost(tx);

    await expect(markPostCommented(tx, draft.id)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });
});
