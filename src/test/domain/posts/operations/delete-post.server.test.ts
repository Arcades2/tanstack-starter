import * as v from "valibot";
import { describe, expect } from "vitest";
import { deletePost } from "@/domain/posts/operations/delete-post.server";
import { getReadablePost } from "@/domain/posts/reader.server";
import { postTargetSchema } from "@/domain/posts/schemas";
import { test } from "@/test/database";
import { createPost } from "@/test/post-factory";
import { createUser } from "@/test/user-factory";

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
