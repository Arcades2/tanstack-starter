import { createAccessControl } from "better-auth/plugins/access";
import {
  adminAc,
  defaultStatements,
  userAc,
} from "better-auth/plugins/admin/access";
import { pageError } from "@/lib/page-error";

const statement = {
  ...defaultStatements,
  post: ["create", "update", "publish", "delete"],
  comment: ["create", "delete-any"],
} as const;

export const ac = createAccessControl(statement);

export const roles = {
  user: ac.newRole({ ...userAc.statements, comment: ["create"] }),
  admin: ac.newRole({
    ...adminAc.statements,
    post: [...statement.post],
    comment: [...statement.comment],
  }),
};

export type Role = keyof typeof roles;

export const roleNames = Object.keys(roles) as Array<Role>;

export const defaultRole: Role = "user";

export type Permissions = {
  [Resource in keyof typeof statement]?: Array<
    (typeof statement)[Resource][number]
  >;
};

export function hasPermission(
  user: { role?: string | null | undefined },
  permissions: Permissions,
): boolean {
  return (user.role ?? defaultRole)
    .split(",")
    .some((role) => isRole(role) && roles[role].authorize(permissions).success);
}

export function isRole(value: string | null | undefined): value is Role {
  return typeof value === "string" && Object.hasOwn(roles, value);
}

export function requirePagePermission(
  user: { role?: string | null | undefined },
  permissions: Permissions,
): void {
  if (!hasPermission(user, permissions)) {
    throw pageError("FORBIDDEN");
  }
}
