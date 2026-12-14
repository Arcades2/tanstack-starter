import { createAccessControl } from "better-auth/plugins/access";
import {
  adminAc,
  defaultStatements,
  userAc,
} from "better-auth/plugins/admin/access";
import { pageError } from "@/lib/page-error";

// Every permission the app knows, by resource: better-auth's admin plugin
// reads `user` and `session`. A Feature adds its resource here.
const statement = {
  ...defaultStatements,
  post: ["create", "update", "publish", "delete"],
} as const;

export const ac = createAccessControl(statement);

// A role is a named set of permissions. Code never tests a role: it tests a
// permission (docs/conventions/permissions.md). Extend a role by spreading
// the permissions of another.
export const roles = {
  user: ac.newRole({ ...userAc.statements }),
  admin: ac.newRole({
    ...adminAc.statements,
    post: [...statement.post],
  }),
};

export type Role = keyof typeof roles;

// Every role, in the order the administration offers them.
export const roleNames = Object.keys(roles) as Array<Role>;

// The role a new user gets.
export const defaultRole: Role = "user";

// What an action requires: some actions on some resources.
export type Permissions = {
  [Resource in keyof typeof statement]?: Array<
    (typeof statement)[Resource][number]
  >;
};

// Whether the user's roles grant the permissions, as better-auth decides it:
// the role field may list several roles, comma-separated, and a user with
// none has the default role. Isomorphic: a page hides what the user cannot
// do with it, while server functions ask better-auth (requirePermission).
export function hasPermission(
  user: { role?: string | null | undefined },
  permissions: Permissions,
): boolean {
  return (user.role ?? defaultRole)
    .split(",")
    .some((role) => isRole(role) && roles[role].authorize(permissions).success);
}

// Whether a value names one of the roles above.
export function isRole(value: string | null | undefined): value is Role {
  return typeof value === "string" && Object.hasOwn(roles, value);
}

// Refuses a page to a user whose roles lack the permissions: the ErrorView's
// access denied, with status 403 during SSR. Call it in the page's
// beforeLoad. A convenience, like the _protected guard: the page's server
// functions check the same permissions themselves (requirePermission).
export function requirePagePermission(
  user: { role?: string | null | undefined },
  permissions: Permissions,
): void {
  if (!hasPermission(user, permissions)) {
    throw pageError("FORBIDDEN");
  }
}
