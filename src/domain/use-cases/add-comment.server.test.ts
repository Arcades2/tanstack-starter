import * as v from "valibot";
import { describe, expect } from "vitest";
import { listComments } from "@/domain/comments/reader.server";
import { addCommentSchema } from "@/domain/comments/schemas";
import { getAuthoredPost } from "@/domain/posts/reader.server";
import { collectAfterCommit } from "@/test/after-commit";
import { test } from "@/test/database";
import { findEmail, uniqueAddress } from "@/test/mailpit";
import { createPost } from "@/test/post-factory";
import { createUser } from "@/test/user-factory";
import { addComment } from "./add-comment.server";

describe("addComment", () => {
  test("writes the comment and dates the post's last one", async ({ tx }) => {
    const updatedAt = new Date("2026-01-01T10:00:00Z");
    const post = await createPost(tx, { publishedAt: new Date(), updatedAt });
    const commenter = await createUser(tx);
    const { afterCommit } = collectAfterCommit();

    const comment = await addComment(
      tx,
      afterCommit,
      commenter.id,
      commentOn(post.id),
    );

    expect(await listComments(tx, post.id)).toMatchObject([{ id: comment.id }]);
    expect(await getAuthoredPost(tx, post.id, post.authorId)).toMatchObject({
      lastCommentedAt: comment.createdAt,
      updatedAt,
    });
  });

  test("emails the post's author once committed", async ({ tx }) => {
    const author = await createUser(tx, { email: uniqueAddress() });
    const post = await createPost(tx, {
      authorId: author.id,
      title: "Notes",
      publishedAt: new Date(),
    });
    const commenter = await createUser(tx, { name: "Charles Babbage" });
    const { afterCommit, commit } = collectAfterCommit();

    await addComment(tx, afterCommit, commenter.id, commentOn(post.id));
    await commit();

    const email = await findEmail(author.email);
    expect(email.Subject).toBe("New comment on “Notes”");
    expect(email.Text).toContain("Charles Babbage");
    expect(email.Text).toContain("Splendid notes.");
    expect(email.Text).toContain(`/posts/${post.id}`);
  });

  test("sends no email to an author commenting their own post", async ({
    tx,
  }) => {
    const author = await createUser(tx, { email: uniqueAddress() });
    const post = await createPost(tx, {
      authorId: author.id,
      publishedAt: new Date(),
    });
    const { afterCommit, effects } = collectAfterCommit();

    await addComment(tx, afterCommit, author.id, commentOn(post.id));

    expect(effects).toHaveLength(1);
  });

  test("a refused comment leaves the post as it was", async ({ tx }) => {
    const closed = await createPost(tx, {
      publishedAt: new Date(),
      closedAt: new Date(),
    });
    const commenter = await createUser(tx);
    const { afterCommit, effects } = collectAfterCommit();

    await expect(
      tx.transaction((inner) =>
        addComment(inner, afterCommit, commenter.id, commentOn(closed.id)),
      ),
    ).rejects.toMatchObject({ code: "posts_error_closed" });

    expect(await listComments(tx, closed.id)).toEqual([]);
    expect(await getAuthoredPost(tx, closed.id, closed.authorId)).toMatchObject(
      { lastCommentedAt: null },
    );
    expect(effects).toEqual([]);
  });

  test("refuses a draft as missing", async ({ tx }) => {
    const draft = await createPost(tx);
    const { afterCommit } = collectAfterCommit();

    await expect(
      addComment(tx, afterCommit, draft.authorId, commentOn(draft.id)),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});

function commentOn(postId: string) {
  return v.parse(addCommentSchema, { postId, body: "Splendid notes." });
}
