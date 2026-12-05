import { v7 } from "uuid";

// The only source of ids: every table's $defaultFn and better-auth's
// generateId. UUID v7 sort by creation time, so inserts stay at the end of
// the primary key index.
export function generateId() {
  return v7();
}
