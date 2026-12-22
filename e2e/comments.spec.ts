import { expect, type Page } from "@playwright/test";
import { findEmail } from "@/test/mailpit";
import {
  accountPassword,
  createAccount,
  signIn,
  signInAs,
  useOwnClientAddress,
} from "./accounts";
import { test } from "./fixtures";
import { createPostComment } from "./post-comment";
import { closePublishedPost, createPublishedPost } from "./published-post";

test.beforeEach(({ context }) => useOwnClientAddress(context));

test("a user comments a post: it shows at once, and its author gets an email", async ({
  page,
}) => {
  const author = await createAccount("Ada Admin", { role: "admin" });
  const post = await createPublishedPost(author.id);
  const commenter = await createAccount("Charles Babbage");
  await signInAs(page, commenter.email);
  await page.goto(`/posts/${post.id}`);
  await expect(page.getByText("No comment yet.")).toBeVisible();

  await page.getByRole("button", { name: "Comment", exact: true }).click();
  await expect(page.getByText("Write your comment.")).toBeVisible();

  await page.getByLabel("Your comment").fill("Splendid notes.");
  await page.getByRole("button", { name: "Comment", exact: true }).click();
  const comment = commentItem(page, "Splendid notes.");
  await expect(comment).toContainText("Sending…", { timeout: 700 });
  await expect(comment).toContainText("Charles Babbage");

  await expect(comment).not.toContainText("Sending…");
  await expect(page.getByText("Your comment is published.")).toBeVisible();
  await expect(page.getByLabel("Your comment")).toHaveValue("");
  await page.reload();
  await expect(comment).toHaveCount(1);

  const email = await findEmail(author.email);
  expect(email.Subject).toBe(`New comment on “${post.title}”`);
  expect(email.Text).toContain("Charles Babbage");
});

test("what a user types while a comment is sent stays in the form", async ({
  page,
}) => {
  const author = await createAccount("Ada Admin", { role: "admin" });
  const post = await createPublishedPost(author.id);
  const commenter = await createAccount();
  await signInAs(page, commenter.email);
  await page.goto(`/posts/${post.id}`);

  await page.getByLabel("Your comment").fill("First thought.");
  await page.getByRole("button", { name: "Comment", exact: true }).click();
  await expect(page.getByText("Sending…")).toBeVisible();
  await page.getByLabel("Your comment").fill("Second thought.");

  await expect(page.getByText("Your comment is published.")).toBeVisible();
  await expect(page.getByLabel("Your comment")).toHaveValue("Second thought.");
});

test("a comment refused as spam goes away, and keeps its text in the form", async ({
  page,
}) => {
  const author = await createAccount("Ada Admin", { role: "admin" });
  const post = await createPublishedPost(author.id);
  const commenter = await createAccount();
  await signInAs(page, commenter.email);
  await page.goto(`/posts/${post.id}`);

  await page.getByLabel("Your comment").fill("Win at my casino");
  await page.getByRole("button", { name: "Comment", exact: true }).click();

  await expect(
    page.getByText("This comment looks like spam: it is not published."),
  ).toBeVisible();
  await expect(commentItem(page, "Win at my casino")).toBeHidden();
  await expect(page.getByLabel("Your comment")).toHaveValue("Win at my casino");
});

test("a user deletes their comment only, an admin anyone's, a visitor none", async ({
  page,
}) => {
  const admin = await createAccount("Ada Admin", { role: "admin" });
  const post = await createPublishedPost(admin.id);
  const charles = await createAccount("Charles Babbage");
  const mary = await createAccount("Mary Somerville");
  await createPostComment({
    postId: post.id,
    authorId: charles.id,
    body: "By Charles.",
  });
  await createPostComment({
    postId: post.id,
    authorId: mary.id,
    body: "By Mary.",
  });
  const byCharles = commentItem(page, "By Charles.");
  const byMary = commentItem(page, "By Mary.");

  await page.goto(`/posts/${post.id}`);
  await expect(byMary).toBeVisible();
  await expect(page.getByRole("button", { name: /^Delete/ })).toHaveCount(0);

  await page.getByRole("link", { name: "Sign in to comment" }).click();
  await signIn(page, charles.email, accountPassword);
  await expect(page).toHaveURL(`/posts/${post.id}`);
  await expect(byMary).toBeVisible();
  await expect(byMary.getByRole("button")).toHaveCount(0);
  await byCharles.getByRole("button", { name: /^Delete/ }).click();
  await expect(page.getByText("The comment is deleted.")).toBeVisible();
  await expect(byCharles).toBeHidden();

  await page.context().clearCookies();
  await signInAs(page, admin.email);
  await page.goto(`/posts/${post.id}`);
  await byMary.getByRole("button", { name: /^Delete/ }).click();
  await expect(byMary).toBeHidden();
  await expect(page.getByText("No comment yet.")).toBeVisible();
});

test("an admin closes a post with a last comment, and nobody comments it anymore", async ({
  page,
}) => {
  const author = await createAccount("Ada Admin", { role: "admin" });
  const closer = await createAccount("Grace Admin", { role: "admin" });
  const post = await createPublishedPost(author.id);
  await signInAs(page, closer.email);
  await page.goto(`/posts/${post.id}`);

  await page.getByRole("button", { name: "Close to comments" }).click();
  await page.getByRole("button", { name: "Close the post" }).click();
  await expect(page.getByText("Say why the post is closed.")).toBeVisible();
  await page.getByLabel("Closing comment").fill("All is said.");
  await page.getByRole("button", { name: "Close the post" }).click();

  await expect(page.getByText(`“${post.title}” is closed.`)).toBeVisible();
  await expect(commentItem(page, "All is said.")).toContainText("Grace Admin");
  await expect(page.getByText(/^Comments closed on/)).toBeVisible();
  await expect(page.getByLabel("Your comment")).toHaveCount(0);
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
});

test("a comment on a post closed meanwhile is refused, and keeps its text", async ({
  page,
}) => {
  const author = await createAccount("Ada Admin", { role: "admin" });
  const post = await createPublishedPost(author.id);
  const commenter = await createAccount();
  await signInAs(page, commenter.email);
  await page.goto(`/posts/${post.id}`);
  await page.getByLabel("Your comment").fill("One more thing.");
  await expect(
    page.getByRole("button", { name: "Close to comments" }),
  ).toHaveCount(0);

  await closePublishedPost(post.id);
  await page.getByRole("button", { name: "Comment", exact: true }).click();

  await expect(
    page.getByText("This post is closed to comments."),
  ).toBeVisible();
  await expect(commentItem(page, "One more thing.")).toBeHidden();
  await expect(page.getByText(/^Comments closed on/)).toBeVisible();
  await expect(page.getByLabel("Your comment")).toHaveValue("One more thing.");
  await expect(
    page.getByRole("button", { name: "Comment", exact: true }),
  ).toHaveCount(0);
});

test("a closing comment typed while someone else closes the post keeps its text", async ({
  page,
}) => {
  const author = await createAccount("Ada Admin", { role: "admin" });
  const post = await createPublishedPost(author.id);
  await signInAs(page, author.email);
  await page.goto(`/posts/${post.id}`);
  await page.getByRole("button", { name: "Close to comments" }).click();
  await page.getByLabel("Closing comment").fill("All is said.");

  await closePublishedPost(post.id);
  await page.getByRole("button", { name: "Close the post" }).click();

  await expect(
    page.getByText("This post is closed to comments."),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Close the post" }),
  ).toHaveCount(0);
  await expect(page.getByLabel("Closing comment")).toHaveValue("All is said.");
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
});

function commentItem(page: Page, body: string) {
  return page.getByRole("listitem").filter({ hasText: body });
}
