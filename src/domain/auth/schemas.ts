import * as v from "valibot";
import { roleNames } from "./permissions";

// The administration's list of users: a page of them, optionally only those
// whose email contains `search`.
export const listUsersSchema = v.object({
  page: v.pipe(v.number(), v.integer(), v.minValue(1)),
  search: v.string(),
});

export type UsersSearch = v.InferOutput<typeof listUsersSchema>;

export const setRoleSchema = v.object({
  userId: v.pipe(v.string(), v.uuid()),
  role: v.picklist(roleNames),
});

export type SetRoleInput = v.InferInput<typeof setRoleSchema>;
