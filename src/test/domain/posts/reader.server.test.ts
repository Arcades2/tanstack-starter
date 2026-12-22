import { describe, expect } from "vitest";
import {
  getAuthoredPost,
  getReadablePost,
  listAuthoredPosts,
  listPublishedPosts,
} from "@/domain/posts/reader.server";
import { test } from "@/test/database";
import { createPost } from "@/test/post-factory";
import { createUser } from "@/test/user-factory";

describe("listPublishedPosts", () => {
  test("lists published posts, newest first, without drafts", async ({
    tx,
  }) => {
    const author = await createUser(tx, { name: "Ada Lovelace" });
    const older = await createPost(tx, {
      authorId: author.id,
      title: "Older",
      publishedAt: new Date("2026-01-01T10:00:00Z"),
    });
    const newer = await createPost(tx, {
      authorId: author.id,
      title: "Newer",
      publishedAt: new Date("2026-02-01T10:00:00Z"),
    });
    await createPost(tx, { authorId: author.id, title: "Draft" });

    const posts = await listPublishedPosts(tx);

    expect(posts.map((post) => post.id)).toEqual([newer.id, older.id]);
    expect(posts[0]).toMatchObject({
      title: "Newer",
      authorName: "Ada Lovelace",
    });
  });
});

describe("getReadablePost", () => {
  test("anyone reads a published post", async ({ tx }) => {
    const published = await createPost(tx, { publishedAt: new Date() });

    expect(await getReadablePost(tx, published.id, null)).toMatchObject({
      id: published.id,
      authorName: "Ada Lovelace",
    });
  });

  test("only its author reads a draft", async ({ tx }) => {
    const draft = await createPost(tx);
    const reader = await createUser(tx);

    expect(await getReadablePost(tx, draft.id, null)).toBeNull();
    expect(await getReadablePost(tx, draft.id, reader.id)).toBeNull();
    expect(await getReadablePost(tx, draft.id, draft.authorId)).toMatchObject({
      id: draft.id,
    });
  });

  test("a missing post, or an id that is no UUID, is null", async ({ tx }) => {
    expect(
      await getReadablePost(tx, "0196a3c4-1b2c-7d3e-8f40-123456789abc", null),
    ).toBeNull();
    expect(await getReadablePost(tx, "not-a-post", null)).toBeNull();
  });
});

describe("listAuthoredPosts", () => {
  test("lists the author's drafts and published posts, newest first", async ({
    tx,
  }) => {
    const author = await createUser(tx);
    const published = await createPost(tx, {
      authorId: author.id,
      createdAt: new Date("2026-01-01T10:00:00Z"),
      publishedAt: new Date("2026-01-02T10:00:00Z"),
    });
    const draft = await createPost(tx, {
      authorId: author.id,
      createdAt: new Date("2026-03-01T10:00:00Z"),
    });
    await createPost(tx, { publishedAt: new Date() });

    const posts = await listAuthoredPosts(tx, author.id);

    expect(posts.map((post) => post.id)).toEqual([draft.id, published.id]);
  });
});

describe("getAuthoredPost", () => {
  test("finds a post its author wrote, and only theirs", async ({ tx }) => {
    const draft = await createPost(tx);
    const other = await createUser(tx);

    expect(await getAuthoredPost(tx, draft.id, draft.authorId)).toMatchObject({
      id: draft.id,
      title: draft.title,
    });
    expect(await getAuthoredPost(tx, draft.id, other.id)).toBeNull();
    expect(await getAuthoredPost(tx, "not-a-post", other.id)).toBeNull();
  });
});
