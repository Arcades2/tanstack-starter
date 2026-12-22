import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { usersPageSize } from "@/domain/auth/constants";
import { canImpersonate, hasPermission } from "@/domain/auth/permissions";
import { authQueries } from "@/domain/auth/queries";
import type { UsersSearch } from "@/domain/auth/schemas";
import { m } from "@/paraglide/messages";
import { Button } from "@/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/ui/table";
import { UserImpersonateButton } from "./user-impersonate-button";
import { UserRoleSelect } from "./user-role-select";

export type UserListProps = { search: UsersSearch };

export function UserList({ search }: UserListProps) {
  const { data } = useSuspenseQuery(authQueries.users(search));
  const { data: session } = useSuspenseQuery(authQueries.session());
  if (!session) {
    return null;
  }
  const canSetRole = hasPermission(session.user, {
    user: ["set-role"],
    session: ["revoke"],
  });
  const pages = Math.max(1, Math.ceil(data.total / usersPageSize));
  return (
    <div className="flex flex-col gap-4">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{m.auth_admin_column_name()}</TableHead>
            <TableHead>{m.auth_admin_column_email()}</TableHead>
            <TableHead>{m.auth_admin_column_role()}</TableHead>
            <TableHead>{m.auth_admin_column_actions()}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.users.length === 0 ? (
            <TableRow>
              <TableCell className="text-muted-foreground" colSpan={4}>
                {m.auth_admin_no_users()}
              </TableCell>
            </TableRow>
          ) : (
            data.users.map((user) => (
              <TableRow key={user.id}>
                <TableCell className="font-medium">{user.name}</TableCell>
                <TableCell>{user.email}</TableCell>
                <TableCell>
                  <UserRoleSelect
                    disabled={!canSetRole || user.id === session.user.id}
                    user={user}
                  />
                </TableCell>
                <TableCell>
                  {canImpersonate(session.user, user) ? (
                    <UserImpersonateButton user={user} />
                  ) : null}
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
      {pages > 1 ? (
        <nav className="flex items-center justify-between gap-4">
          <PageLink
            disabled={search.page <= 1}
            label={m.auth_admin_page_previous()}
            search={{ ...search, page: search.page - 1 }}
          />
          <span className="text-muted-foreground text-sm">
            {m.auth_admin_page_status({ page: search.page, pages })}
          </span>
          <PageLink
            disabled={search.page >= pages}
            label={m.auth_admin_page_next()}
            search={{ ...search, page: search.page + 1 }}
          />
        </nav>
      ) : null}
    </div>
  );
}

type PageLinkProps = {
  search: UsersSearch;
  label: string;
  disabled: boolean;
};

function PageLink({ search, label, disabled }: PageLinkProps) {
  if (disabled) {
    return (
      <Button disabled variant="outline">
        {label}
      </Button>
    );
  }
  return (
    <Button
      nativeButton={false}
      render={<Link search={search} to="/admin" />}
      variant="outline"
    >
      {label}
    </Button>
  );
}
