import * as v from "valibot";
import { describe, expect } from "vitest";
import {
  getAuthoredPost,
  getReadablePost,
  listPublishedPosts,
} from "@/domain/posts/reader.server";
import {
  editPostSchema,
  postContentSchema,
  postTargetSchema,
} from "@/domain/posts/schemas";
import {
  deletePost,
  draftPost,
  editPost,
  publishPost,
} from "@/domain/posts/service.server";
import { test } from "@/test/database";
import { createPost } from "@/test/post-factory";
import { createUser } from "@/test/user-factory";

describe("draftPost", () => {
  test("writes a draft by the author, which nobody else sees", async ({
    tx,
  }) => {
    const author = await createUser(tx);

    const draft = await draftPost(
      tx,
      author.id,
      v.parse(postContentSchema, {
        title: "Notes on the Engine",
        body: "Note G computes Bernoulli numbers.",
      }),
    );

    expect(await getAuthoredPost(tx, draft.id, author.id)).toMatchObject({
      title: "Notes on the Engine",
      body: "Note G computes Bernoulli numbers.",
      publishedAt: null,
    });
    expect(await listPublishedPosts(tx)).toEqual([]);
  });
});

describe("editPost", () => {
  test("rewrites the author's post", async ({ tx }) => {
    const draft = await createPost(tx);

    await editPost(
      tx,
      draft.authorId,
      v.parse(editPostSchema, {
        postId: draft.id,
        title: "Sketch of the Engine",
        body: "Translated, with notes.",
      }),
    );

    expect(await getAuthoredPost(tx, draft.id, draft.authorId)).toMatchObject({
      title: "Sketch of the Engine",
      body: "Translated, with notes.",
    });
  });

  test("refuses another author's post as missing", async ({ tx }) => {
    const draft = await createPost(tx);
    const other = await createUser(tx);

    await expect(
      editPost(
        tx,
        other.id,
        v.parse(editPostSchema, {
          postId: draft.id,
          title: "Mine",
          body: "Mine",
        }),
      ),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(await getAuthoredPost(tx, draft.id, draft.authorId)).toMatchObject({
      title: draft.title,
    });
  });
});

describe("publishPost", () => {
  test("makes the draft readable by anyone", async ({ tx }) => {
    const draft = await createPost(tx);

    await publishPost(
      tx,
      draft.authorId,
      v.parse(postTargetSchema, { postId: draft.id }),
    );

    expect(await getReadablePost(tx, draft.id, null)).toMatchObject({
      id: draft.id,
    });
  });

  test("keeps the first publication date", async ({ tx }) => {
    const publishedAt = new Date("2026-01-01T10:00:00Z");
    const published = await createPost(tx, { publishedAt });

    await publishPost(
      tx,
      published.authorId,
      v.parse(postTargetSchema, { postId: published.id }),
    );

    expect(
      await getAuthoredPost(tx, published.id, published.authorId),
    ).toMatchObject({ publishedAt });
  });

  test("refuses another author's post as missing", async ({ tx }) => {
    const draft = await createPost(tx);
    const other = await createUser(tx);

    await expect(
      publishPost(
        tx,
        other.id,
        v.parse(postTargetSchema, { postId: draft.id }),
      ),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(await getReadablePost(tx, draft.id, null)).toBeNull();
  });
});

describe("deletePost", () => {
  test("deletes the author's post", async ({ tx }) => {
    const published = await createPost(tx, { publishedAt: new Date() });

    await deletePost(
      tx,
      published.authorId,
      v.parse(postTargetSchema, { postId: published.id }),
    );

    expect(await getReadablePost(tx, published.id, null)).toBeNull();
  });

  test("refuses another author's post as missing", async ({ tx }) => {
    const published = await createPost(tx, { publishedAt: new Date() });
    const other = await createUser(tx);

    await expect(
      deletePost(
        tx,
        other.id,
        v.parse(postTargetSchema, { postId: published.id }),
      ),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(await getReadablePost(tx, published.id, null)).not.toBeNull();
  });
});
