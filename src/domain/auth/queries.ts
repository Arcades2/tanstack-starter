import { queryOptions } from "@tanstack/react-query";
import type { UsersSearch } from "./schemas";
import { getAuthMethodsFn, getSessionFn, listUsersFn } from "./server-fns";

export const authQueries = {
  all: () => ["auth"] as const,
  session: () =>
    queryOptions({
      queryKey: [...authQueries.all(), "session"],
      queryFn: () => getSessionFn(),
    }),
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
