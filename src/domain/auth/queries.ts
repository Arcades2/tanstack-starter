import { queryOptions } from "@tanstack/react-query";
import type { UsersSearch } from "./schemas";
import { getAuthMethodsFn, getSessionFn, listUsersFn } from "./server-fns";

// Every read of the feature. Each key starts with `all()`: signing in or out
// resets them all.
export const authQueries = {
  all: () => ["auth"] as const,
  session: () =>
    queryOptions({
      queryKey: [...authQueries.all(), "session"],
      queryFn: () => getSessionFn(),
    }),
  // Set by the env, so read once.
  methods: () =>
    queryOptions({
      queryKey: [...authQueries.all(), "methods"],
      queryFn: () => getAuthMethodsFn(),
      staleTime: Number.POSITIVE_INFINITY,
    }),
  users: (search: UsersSearch) =>
    queryOptions({
      queryKey: [...authQueries.all(), "users", search],
      queryFn: () => listUsersFn({ data: search }),
    }),
};
