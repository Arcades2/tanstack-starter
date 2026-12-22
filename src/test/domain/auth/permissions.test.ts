import { describe, expect, test } from "vitest";
import { canImpersonate, hasPermission } from "@/domain/auth/permissions";

describe("hasPermission", () => {
  test("a user cannot list users", () => {
    expect(hasPermission({ role: "user" }, { user: ["list"] })).toBe(false);
  });

  test("an admin lists users, changes their role and revokes their sessions", () => {
    expect(
      hasPermission(
        { role: "admin" },
        { user: ["list", "set-role"], session: ["revoke"] },
      ),
    ).toBe(true);
  });

  test("an admin cannot impersonate another admin", () => {
    expect(
      hasPermission({ role: "admin" }, { user: ["impersonate-admins"] }),
    ).toBe(false);
  });

  test("a user without a role has the user role's permissions", () => {
    expect(hasPermission({ role: null }, { user: ["list"] })).toBe(false);
  });

  test("an unknown role grants nothing", () => {
    expect(hasPermission({ role: "owner" }, { user: ["list"] })).toBe(false);
  });

  test("a user with several roles has the permissions of each", () => {
    expect(hasPermission({ role: "user,admin" }, { user: ["list"] })).toBe(
      true,
    );
  });
});

describe("canImpersonate", () => {
  const admin = { role: "admin" };

  test("an admin impersonates a user", () => {
    expect(canImpersonate(admin, { role: "user", banned: false })).toBe(true);
  });

  test("an admin impersonates a user without a role", () => {
    expect(canImpersonate(admin, { role: null, banned: null })).toBe(true);
  });

  test.each(["admin", "user,admin"])(
    "nobody impersonates a user whose role is %s",
    (role) => {
      expect(canImpersonate(admin, { role, banned: false })).toBe(false);
    },
  );

  test("nobody impersonates a banned user", () => {
    expect(canImpersonate(admin, { role: "user", banned: true })).toBe(false);
  });

  test("a user impersonates nobody", () => {
    expect(
      canImpersonate({ role: "user" }, { role: "user", banned: false }),
    ).toBe(false);
  });
});
