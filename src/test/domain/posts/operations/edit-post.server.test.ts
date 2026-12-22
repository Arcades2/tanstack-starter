import * as v from "valibot";
import { describe, expect } from "vitest";
import { editPost } from "@/domain/posts/operations/edit-post.server";
import { getAuthoredPost } from "@/domain/posts/reader.server";
import { editPostSchema } from "@/domain/posts/schemas";
import { test } from "@/test/database";
import { createPost } from "@/test/post-factory";
import { createUser } from "@/test/user-factory";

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
