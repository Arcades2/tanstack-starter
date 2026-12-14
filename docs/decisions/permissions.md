# Permissions decisions

Why the code does what its names cannot say, by file.

- `src/domain/auth/permissions.ts`: `hasPermission` decides as
  better-auth does: the role field may list several roles, comma-separated,
  and a user with none has the default role.
- `src/domain/auth/server-fns.ts`: `setRoleFn` revokes the user's sessions
  after changing the role. better-auth writes outside our transaction, so no
  `transactionMiddleware`. An admin cannot change their own role, so the
  last admin cannot lock everyone out.
