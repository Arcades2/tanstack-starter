import { describe, expect, test } from "vitest";
import { renderCommentAdded } from "@/emails/comment-added";

describe("renderCommentAdded", () => {
  test("shows the comment and links the post, in the locale it receives", async () => {
    const url = "https://example.test/posts/1";

    const email = await renderCommentAdded({
      commenterName: "Charles Babbage",
      postTitle: "Notes",
      body: "Splendid <notes>.",
      url,
      locale: "fr",
    });

    expect(email.template).toBe("comment-added");
    expect(email.subject).toBe("Nouveau commentaire sur « Notes »");
    expect(email.html).toContain(`href="${url}"`);
    expect(email.html).toContain("Splendid &lt;notes&gt;.");
    expect(email.text).toContain("Charles Babbage a commenté votre article");
  });
});
