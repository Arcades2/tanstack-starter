import * as v from "valibot";
import { describe, expect } from "vitest";
import { writeComment } from "@/domain/comments/operations/write-comment.server";
import { listComments } from "@/domain/comments/reader.server";
import { addCommentSchema } from "@/domain/comments/schemas";
import { getAuthoredPost } from "@/domain/posts/reader.server";
import { test } from "@/test/database";
import { createPost } from "@/test/post-factory";
import { createUser } from "@/test/user-factory";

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

  test("dates the post's last comment", async ({ tx }) => {
    const post = await createPost(tx, { publishedAt: new Date() });

    const comment = await writeComment(tx, post.authorId, commentOn(post.id));

    expect(await getAuthoredPost(tx, post.id, post.authorId)).toMatchObject({
      lastCommentedAt: comment.createdAt,
    });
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

function commentOn(postId: string, body = "Would it compose music too?") {
  return v.parse(addCommentSchema, { postId, body });
}
