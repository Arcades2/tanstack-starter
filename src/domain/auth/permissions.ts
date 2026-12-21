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

export const adminRoles: Array<Role> = ["admin"];

export type Permissions = {
  [Resource in keyof typeof statement]?: Array<
    (typeof statement)[Resource][number]
  >;
};

export function hasPermission(
  user: { role?: string | null | undefined },
  permissions: Permissions,
): boolean {
  return rolesOf(user).some(
    (role) => roles[role].authorize(permissions).success,
  );
}

export function canImpersonate(
  user: { role?: string | null | undefined },
  target: { role: string | null; banned: boolean | null },
): boolean {
  if (target.banned || !hasPermission(user, { user: ["impersonate"] })) {
    return false;
  }
  const targetIsAdmin = rolesOf(target).some((role) =>
    adminRoles.includes(role),
  );
  return (
    !targetIsAdmin || hasPermission(user, { user: ["impersonate-admins"] })
  );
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

function rolesOf(user: { role?: string | null | undefined }): Array<Role> {
  return (user.role ?? defaultRole).split(",").filter(isRole);
}
