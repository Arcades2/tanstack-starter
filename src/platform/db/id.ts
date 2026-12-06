import { v7 } from "uuid";

// The source of ids for our tables, through their $defaultFn (better-auth
// fills its own tables' ids). UUID v7 sorts by creation time, so inserts
// stay at the end of the primary key index.
export function generateId() {
  return v7();
}
