# Permissions decisions

Why the code does what its names cannot say, by file.

- `src/domain/auth/permissions.ts`: `hasPermission` decides as
  better-auth does: the role field may list several roles, comma-separated,
  and a user with none has the default role.
- `src/domain/auth/permissions.ts`: `adminRoles` is also what better-auth's
  admin plugin reads to refuse the impersonation of an admin, so the button
  and the server agree. `canImpersonate` hides the button from a user whose
  ban has run out too, until they sign in and better-auth lifts it.
- `src/domain/auth/server-fns.ts`: `setRoleFn` revokes the user's sessions
  after changing the role. better-auth writes outside our transaction, so no
  `transactionMiddleware`. An admin cannot change their own role, so the
  last admin cannot lock everyone out.
