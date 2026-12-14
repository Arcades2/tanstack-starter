import * as v from "valibot";
import { roleNames } from "./permissions";

// The administration's list of users: a page of them, optionally only those
// whose email contains `search`.
export const listUsersSchema = v.object({
  page: v.pipe(v.number(), v.integer(), v.minValue(1)),
  search: v.string(),
});

// The page and the filter of the administration's list, as its URL holds them.
export type UsersSearch = v.InferOutput<typeof listUsersSchema>;

// The user whose role changes, and their new role.
export const setRoleSchema = v.object({
  userId: v.pipe(v.string(), v.uuid()),
  role: v.picklist(roleNames),
});

// What authMutations.setRole() takes.
export type SetRoleInput = v.InferInput<typeof setRoleSchema>;
