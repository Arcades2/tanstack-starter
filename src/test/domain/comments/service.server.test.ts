import { HttpResponse, http } from "msw";
import * as v from "valibot";
import { describe, expect } from "vitest";
import { listComments } from "@/domain/comments/reader.server";
import {
  addCommentSchema,
  commentTargetSchema,
} from "@/domain/comments/schemas";
import {
  deleteAnyComment,
  deleteOwnComment,
  refuseSpam,
  writeComment,
} from "@/domain/comments/service.server";
import { spamCheckUrl } from "@/platform/spam-check.server";
import { createComment } from "@/test/comment-factory";
import { test } from "@/test/database";
import { mockServer } from "@/test/mock-server";
import { createPost } from "@/test/post-factory";
import { createUser } from "@/test/user-factory";

describe("refuseSpam", () => {
  test("refuses a comment the spam check flags", async () => {
    mockServer.use(
      http.post(spamCheckUrl, () => HttpResponse.json({ spam: true })),
    );

    await expect(refuseSpam(commentOn(anyPostId))).rejects.toMatchObject({
      code: "comments_error_spam",
    });
  });

  test("lets through a comment the spam check clears", async () => {
    mockServer.use(
      http.post(spamCheckUrl, () => HttpResponse.json({ spam: false })),
    );

    await expect(refuseSpam(commentOn(anyPostId))).resolves.toBeUndefined();
  });

  test("lets the comment through when the spam check is down", async () => {
    mockServer.use(
      http.post(spamCheckUrl, () => new HttpResponse(null, { status: 503 })),
    );

    await expect(refuseSpam(commentOn(anyPostId))).resolves.toBeUndefined();
  });
});

describe("writeComment", () => {
  test("writes the user's comment on a published post", async ({ tx }) => {
    const post = await createPost(tx, { publishedAt: new Date() });
    const commenter = await createUser(tx, { name: "Charles Babbage" });

    await writeComment(tx, commenter.id, commentOn(post.id, "Splendid notes."));

    expect(await listComments(tx, post.id)).toMatchObject([
      {
        authorId: commenter.id,
        authorName: "Charles Babbage",
        body: "Splendid notes.",
      },
    ]);
  });

  test("refuses a draft as missing, even from its author", async ({ tx }) => {
    const draft = await createPost(tx);

    await expect(
      writeComment(tx, draft.authorId, commentOn(draft.id)),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(await listComments(tx, draft.id)).toEqual([]);
  });

  test("refuses a closed post", async ({ tx }) => {
    const closed = await createPost(tx, {
      publishedAt: new Date(),
      closedAt: new Date(),
    });
    const commenter = await createUser(tx);

    await expect(
      writeComment(tx, commenter.id, commentOn(closed.id)),
    ).rejects.toMatchObject({ code: "posts_error_closed" });
    expect(await listComments(tx, closed.id)).toEqual([]);
  });
});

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

function commentOn(postId: string, body = "Would it compose music too?") {
  return v.parse(addCommentSchema, { postId, body });
}

function target(commentId: string) {
  return v.parse(commentTargetSchema, { commentId });
}

const anyPostId = "0196a3c4-1b2c-7d3e-8f40-123456789abc";

const noCommentId = "0196a3c4-1b2c-7d3e-8f40-123456789abd";
