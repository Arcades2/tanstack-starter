import * as v from "valibot";
import { describe, expect } from "vitest";
import { draftPost } from "@/domain/posts/operations/draft-post.server";
import {
  getAuthoredPost,
  listPublishedPosts,
} from "@/domain/posts/reader.server";
import { postContentSchema } from "@/domain/posts/schemas";
import { test } from "@/test/database";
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
