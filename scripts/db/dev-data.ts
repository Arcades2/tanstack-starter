import { seed } from "drizzle-seed";
import { auth } from "@/domain/auth/instance.server";
import { db } from "@/platform/db/client.server";
import { user } from "@/platform/db/schema/auth";
import { seedExampleData } from "./example-data";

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
  await seedExampleData(admin.id);
  return devAdmin;
}

const devAdmin = {
  name: "Ada Admin",
  email: "admin@example.com",
  password: "admin password",
};

// Made-up users, the same on every run (drizzle-seed is deterministic), so
// the administration has a list to page through. They have no password.
const userCount = 45;
