import { HttpResponse, http } from "msw";
import * as v from "valibot";
import { describe, expect } from "vitest";
import { refuseSpam } from "@/domain/comments/operations/refuse-spam.server";
import { addCommentSchema } from "@/domain/comments/schemas";
import { spamCheckUrl } from "@/platform/spam-check.server";
import { test } from "@/test/database";
import { mockServer } from "@/test/mock-server";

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

function commentOn(postId: string) {
  return v.parse(addCommentSchema, {
    postId,
    body: "Would it compose music too?",
  });
}

const anyPostId = "0196a3c4-1b2c-7d3e-8f40-123456789abc";
