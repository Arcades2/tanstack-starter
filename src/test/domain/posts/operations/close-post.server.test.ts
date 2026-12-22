import * as v from "valibot";
import { describe, expect } from "vitest";
import { addComment } from "@/domain/comments/operations/add-comment.server";
import { listComments } from "@/domain/comments/reader.server";
import { addCommentSchema } from "@/domain/comments/schemas";
import { closePost } from "@/domain/posts/operations/close-post.server";
import { getAuthoredPost } from "@/domain/posts/reader.server";
import { closePostSchema } from "@/domain/posts/schemas";
import { collectAfterCommit } from "@/test/after-commit";
import { test } from "@/test/database";
import { createPost } from "@/test/post-factory";
import { createUser } from "@/test/user-factory";

describe("closePost", () => {
  test("closes the post on a last comment by whoever closes it", async ({
    tx,
  }) => {
    const updatedAt = new Date("2026-01-01T10:00:00Z");
    const post = await createPost(tx, { publishedAt: new Date(), updatedAt });
    const closer = await createUser(tx, { name: "Grace Admin" });
    const { afterCommit } = collectAfterCommit();

    const comment = await closePost(
      tx,
      afterCommit,
      closer.id,
      closingOf(post.id),
    );

    expect(await listComments(tx, post.id)).toMatchObject([
      {
        id: comment.id,
        authorName: "Grace Admin",
        body: "All is said, thank you.",
      },
    ]);
    expect(await getAuthoredPost(tx, post.id, post.authorId)).toMatchObject({
      closedAt: comment.createdAt,
      lastCommentedAt: comment.createdAt,
      updatedAt,
    });
  });

  test("a closed post refuses the next comment", async ({ tx }) => {
    const post = await createPost(tx, { publishedAt: new Date() });
    const commenter = await createUser(tx);
    const { afterCommit } = collectAfterCommit();
    await closePost(tx, afterCommit, post.authorId, closingOf(post.id));

    await expect(
      addComment(
        tx,
        afterCommit,
        commenter.id,
        v.parse(addCommentSchema, { postId: post.id, body: "One more thing." }),
      ),
    ).rejects.toMatchObject({ code: "posts_error_closed" });

    expect(await listComments(tx, post.id)).toHaveLength(1);
  });

  test("refuses to close a post twice, and keeps the first closing", async ({
    tx,
  }) => {
    const closedAt = new Date("2026-01-01T10:00:00Z");
    const closed = await createPost(tx, { publishedAt: closedAt, closedAt });
    const { afterCommit, effects } = collectAfterCommit();

    await expect(
      tx.transaction((inner) =>
        closePost(inner, afterCommit, closed.authorId, closingOf(closed.id)),
      ),
    ).rejects.toMatchObject({ code: "posts_error_closed" });

    expect(await listComments(tx, closed.id)).toEqual([]);
    expect(await getAuthoredPost(tx, closed.id, closed.authorId)).toMatchObject(
      { closedAt, lastCommentedAt: null },
    );
    expect(effects).toEqual([]);
  });

  test("refuses a draft as missing", async ({ tx }) => {
    const draft = await createPost(tx);
    const { afterCommit } = collectAfterCommit();

    await expect(
      closePost(tx, afterCommit, draft.authorId, closingOf(draft.id)),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});

describe("closePostSchema", () => {
  test("requires a closing comment", () => {
    expect(
      v.safeParse(closePostSchema, { postId: anyPostId, closingComment: "" })
        .success,
    ).toBe(false);
  });
});

function closingOf(postId: string) {
  return v.parse(closePostSchema, {
    postId,
    closingComment: "All is said, thank you.",
  });
}

const anyPostId = "0196a3c4-1b2c-7d3e-8f40-123456789abc";
