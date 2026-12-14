import { seed } from "drizzle-seed";
import * as v from "valibot";
import { auth } from "@/domain/auth/instance.server";
import { postContentSchema, postTargetSchema } from "@/domain/posts/schemas";
import { draftPost, publishPost } from "@/domain/posts/service.server";
import { db } from "@/platform/db/client.server";
import { user } from "@/platform/db/schema/auth";

export async function seedDevData() {
  const [existing] = await db.select({ id: user.id }).from(user).limit(1);
  if (existing) {
    throw new Error(
      "The database already has users: run `make reset`, then `make db-seed`.",
    );
  }
  // Through better-auth, which hashes the password as sign-in expects.
  const { user: admin } = await auth.api.createUser({
    body: { ...devAdmin, role: "admin", data: { emailVerified: true } },
  });
  for (const { published, ...content } of devPosts) {
    // One transaction per post, in order: publishPost dates a post with the
    // transaction's now(), so each one is published after the one before.
    // biome-ignore lint/performance/noAwaitInLoops: see above.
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
  return devAdmin;
}

// The account to sign in with locally. Development only: scripts/db/seed.ts
// refuses any database outside compose.
const devAdmin = {
  name: "Ada Admin",
  email: "admin@example.com",
  password: "admin password",
};

// Made-up users, the same on every run (drizzle-seed is deterministic), so
// the administration has a list to page through. They have no password.
const userCount = 45;

// The Example's posts, by the admin: published ones for /posts, and a draft
// only the admin reads.
const devPosts = [
  {
    title: "Notes on the Analytical Engine",
    body: "The engine weaves algebraic patterns as the Jacquard loom weaves flowers and leaves.\n\nNote G describes how it would compute Bernoulli numbers.",
    published: true,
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
