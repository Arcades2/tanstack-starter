import { eq } from "drizzle-orm";
import * as v from "valibot";
import { addComment } from "@/domain/comments/operations/add-comment.server";
import { addCommentSchema } from "@/domain/comments/schemas";
import { closePost } from "@/domain/posts/operations/close-post.server";
import { draftPost } from "@/domain/posts/operations/draft-post.server";
import { publishPost } from "@/domain/posts/operations/publish-post.server";
import { listPublishedPosts } from "@/domain/posts/reader.server";
import {
  closePostSchema,
  postContentSchema,
  postTargetSchema,
} from "@/domain/posts/schemas";
import { db } from "@/platform/db/client.server";
import { user } from "@/platform/db/schema/auth";

export async function seedExampleData(adminId: string) {
  await seedPosts(adminId);
  await seedComments(adminId);
}

async function seedPosts(adminId: string) {
  for (const { published, closingComment, ...content } of devPosts) {
    // biome-ignore lint/performance/noAwaitInLoops: in order, so each post is published after the one before.
    await db.transaction(async (tx) => {
      const post = await draftPost(
        tx,
        adminId,
        v.parse(postContentSchema, content),
      );
      if (published) {
        await publishPost(
          tx,
          adminId,
          v.parse(postTargetSchema, { postId: post.id }),
        );
      }
      if (closingComment !== undefined) {
        await closePost(
          tx,
          dropEffects,
          adminId,
          v.parse(closePostSchema, { postId: post.id, closingComment }),
        );
      }
    });
  }
}

async function seedComments(adminId: string) {
  const [published] = await listPublishedPosts(db);
  const [reader] = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.role, "user"))
    .orderBy(user.email)
    .limit(1);
  if (!(published && reader)) {
    throw new Error("The seed wrote no published post, or no user.");
  }
  const comments = [
    { authorId: reader.id, body: "Glad to find this blog." },
    { authorId: adminId, body: "Welcome! Sign in to leave a comment too." },
  ];
  for (const { authorId, body } of comments) {
    // biome-ignore lint/performance/noAwaitInLoops: in order, so the answer is dated after the comment.
    await db.transaction((tx) =>
      addComment(
        tx,
        dropEffects,
        authorId,
        v.parse(addCommentSchema, { postId: published.id, body }),
      ),
    );
  }
}

function dropEffects() {
  return;
}

const devPosts: Array<DevPost> = [
  {
    title: "Notes on the Analytical Engine",
    body: "The engine weaves algebraic patterns as the Jacquard loom weaves flowers and leaves.\n\nNote G describes how it would compute Bernoulli numbers.",
    published: true,
    closingComment: "All is said here: this post is closed.",
  },
  {
    title: "Welcome to the blog",
    body: "This post is published: anyone can read it at /posts.\n\nSign in as the admin to write, publish or delete posts from My posts.",
    published: true,
  },
  {
    title: "An unfinished draft",
    body: "Only its author reads a draft, until it is published.",
    published: false,
  },
];

type DevPost = {
  title: string;
  body: string;
  published: boolean;
  closingComment?: string;
};
