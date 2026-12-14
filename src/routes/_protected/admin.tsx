import { createFileRoute, stripSearchParams } from "@tanstack/react-router";
import * as v from "valibot";
import { UserList } from "@/components/user-list";
import { UserSearchForm } from "@/components/user-search-form";
import { requirePagePermission } from "@/domain/auth/permissions";
import { authQueries } from "@/domain/auth/queries";
import { pageTitle } from "@/lib/site-config";
import { m } from "@/paraglide/messages";

// The first page of every user, which the URL leaves out. A malformed page
// or search in the URL falls back to it.
const defaultSearch = { page: 1, search: "" };

const adminSearchSchema = v.object({
  page: v.fallback(
    v.optional(
      v.pipe(v.number(), v.integer(), v.minValue(1)),
      defaultSearch.page,
    ),
    defaultSearch.page,
  ),
  search: v.fallback(
    v.optional(v.string(), defaultSearch.search),
    defaultSearch.search,
  ),
});

// The users and their roles, for whoever may list them.
export const Route = createFileRoute("/_protected/admin")({
  validateSearch: adminSearchSchema,
  search: { middlewares: [stripSearchParams(defaultSearch)] },
  beforeLoad: ({ context }) => {
    requirePagePermission(context.session.user, { user: ["list"] });
  },
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) =>
    context.queryClient.ensureQueryData(authQueries.users(deps)),
  head: () => ({ meta: [{ title: pageTitle(m.auth_admin_title()) }] }),
  component: Admin,
});

function Admin() {
  const search = Route.useSearch();
  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold">{m.auth_admin_title()}</h1>
        <p className="text-muted-foreground">{m.auth_admin_description()}</p>
      </div>
      <UserSearchForm key={search.search} search={search.search} />
      <UserList search={search} />
    </main>
  );
}
