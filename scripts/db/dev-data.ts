import { eq } from "drizzle-orm";
import { seed } from "drizzle-seed";
import * as v from "valibot";
import { auth } from "@/domain/auth/instance.server";
import { addCommentSchema } from "@/domain/comments/schemas";
import { listPublishedPosts } from "@/domain/posts/reader.server";
import {
  closePostSchema,
  postContentSchema,
  postTargetSchema,
} from "@/domain/posts/schemas";
import { draftPost, publishPost } from "@/domain/posts/service.server";
import { addComment } from "@/domain/use-cases/add-comment.server";
import { closePost } from "@/domain/use-cases/close-post.server";
import { db } from "@/platform/db/client.server";
import { user } from "@/platform/db/schema/auth";

export async function seedDevData() {
  const [existing] = await db.select({ id: user.id }).from(user).limit(1);
  if (existing) {
    throw new Error(
      "The database already has users: run `make reset`, then `make db-seed`.",
    );
  }
  const { user: admin } = await auth.api.createUser({
    body: { ...devAdmin, role: "admin", data: { emailVerified: true } },
  });
  for (const { published, closingComment, ...content } of devPosts) {
    // biome-ignore lint/performance/noAwaitInLoops: in order, so each post is published after the one before.
    await db.transaction(async (tx) => {
      const post = await draftPost(
        tx,
        admin.id,
        v.parse(postContentSchema, content),
      );
      if (published) {
        await publishPost(
          tx,
          admin.id,
          v.parse(postTargetSchema, { postId: post.id }),
        );
      }
      if (closingComment !== undefined) {
        await closePost(
          tx,
          dropEffects,
          admin.id,
          v.parse(closePostSchema, { postId: post.id, closingComment }),
        );
      }
    });
  }
  await seed(db, { user }, { seed: 1 }).refine((f) => ({
    user: {
      count: userCount,
      columns: {
        name: f.fullName(),
        email: f.email(),
        emailVerified: f.default({ defaultValue: true }),
        image: f.default({ defaultValue: null }),
        role: f.default({ defaultValue: "user" }),
        banned: f.default({ defaultValue: false }),
        banReason: f.default({ defaultValue: null }),
        banExpires: f.default({ defaultValue: null }),
      },
    },
  }));
  await seedComments(admin.id);
  return devAdmin;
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

const devAdmin = {
  name: "Ada Admin",
  email: "admin@example.com",
  password: "admin password",
};

// Made-up users, the same on every run (drizzle-seed is deterministic), so
// the administration has a list to page through. They have no password.
const userCount = 45;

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
