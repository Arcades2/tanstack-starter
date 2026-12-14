import { describe, expect, test } from "vitest";
import { hasPermission } from "./permissions";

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
