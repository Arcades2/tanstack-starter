# Permissions

## Roles are sets of permissions, defined in `permissions.ts`

`src/domain/auth/permissions.ts` (isomorphic) declares every permission,
by resource, in `statement`, and every role in `roles`, built with
`ac.newRole` on better-auth's access control. A Feature adds its resource to
`statement` and grants it to roles there; a role's permissions are spread from
better-auth's own role (`adminAc`, `userAc`), then extended. A new user gets `defaultRole` (`user`).

Why: better-auth's admin plugin and our checks read the same definitions,
and a permission moves between roles in one file, with no migration.

```ts
const statement = {
  ...defaultStatements,
  post: ["create", "update", "publish", "close", "delete"],
  comment: ["create", "delete-any"],
} as const;
export const roles = {
  user: ac.newRole({ ...userAc.statements, comment: ["create"] }),
  admin: ac.newRole({
    ...adminAc.statements,
    post: [...statement.post],
    comment: [...statement.comment],
  }),
};
```

## Code checks permissions, never role names

Gate an action or a UI element on a permission from
`domain/auth/permissions.ts`, never on `user.role`.

Why: a role is a named set of permissions; adding a role or moving a
permission between roles must not touch the code that checks it, and needs no
migration.

```ts
requirePermission({ post: ["publish"] });
```

Check: `tooling/biome/permissions-not-roles.grit` (comparisons, `switch` and
`.includes()` on a `role`), off for `domain/auth/permissions.ts`, where roles
are defined. Need to tell a role from a string? `isRole(value)` lives there.

## The server function is the gate; pages and links follow it

Three checks, one per place, on the same permissions:

- A server function reserved to some users lists
  `requirePermission({...})` (`src/middleware/auth.ts`) after
  `authMiddleware`. It asks better-auth (`auth.api.userHasPermission`), which
  reads the session and the user from the database: a role just changed
  applies at once, and a revoked session is `UNAUTHENTICATED`. A refusal is
  `AppError("FORBIDDEN")`.
- A page reserved to some users calls `requirePagePermission(user, {...})`
  (`domain/auth/permissions.ts`) in its `beforeLoad`: the ErrorView's access denied,
  with status 403 during SSR.
- A link or a button shows only if `hasPermission(user, {...})`
  (`domain/auth/permissions.ts`) holds.

Why: only the server function protects the data. The page and the link
read the session the browser holds, which can be stale, and only spare the
user a refusal.

```ts
// src/routes/_protected/admin.tsx
beforeLoad: ({ context }) => {
  requirePagePermission(context.session.user, { user: ["list"] });
},
// src/domain/auth/server-fns.ts
export const listUsersFn = createServerFn()
  .middleware([authMiddleware, requirePermission({ user: ["list"] })])
  …
// src/components/app-user-menu.tsx
{hasPermission(user, { user: ["list"] }) ? (
  <DropdownMenuItem render={<Link to="/admin" />}>…</DropdownMenuItem>
) : null}
```

## A role change reaches the user's devices within 5 minutes

Changing a role (`setRoleFn`) revokes the user's sessions. Server functions
behind `requirePermission` see the new role at once. Everywhere else the
session cookie cache keeps the old session, role included, for up to 5
minutes (`cookieCache.maxAge` in `instance.server.ts`); then the user signs
in again and gets the new role. An admin cannot change their own role.

Why: the cookie cache spares a database read on every request; better-auth
cannot revoke a cookie it has already signed. Gating every privileged
server function with `requirePermission` is what makes a removed permission
immediate.

```ts
// src/domain/auth/server-fns.ts
await auth.api.setRole({ headers, body: { userId, role } });
await auth.api.revokeUserSessions({ headers, body: { userId } });
```

## Acting on one's own and on anyone's are two server functions

When a user may act on what they own and some roles on anyone's, write two
server functions and two operations: one filters on the owner and needs no
permission beyond being signed in, the other lists `requirePermission` with a
`<action>-any` permission. The component picks one.

Why: a single function would have to check the permission inside the handler,
on the cached session, where a removed role still holds for 5 minutes.

```ts
// src/domain/comments/server-fns.ts
export const deleteOwnCommentFn = … // where id = … and author_id = …
export const deleteAnyCommentFn = createServerFn({ method: "POST" })
  .middleware([
    authMiddleware,
    requirePermission({ comment: ["delete-any"] }),
    transactionMiddleware,
  ])
```

## What would take over an account is refused while impersonating

An impersonating admin does what the user does, except what would take the
account from them: password, email, sessions, deletion. A server function
that does such a thing lists `forbidImpersonation` (`src/middleware/auth.ts`)
right after `authMiddleware`; a better-auth endpoint goes in
`pathsForbiddenWhileImpersonating` (`src/domain/auth/instance.server.ts`).
Both refuse with `FORBIDDEN`. The UI hides the matching button when
`session.session.impersonatedBy` is set.

Why: during an impersonation the session is the user's, so no permission
tells the admin apart from them.

```ts
// a server function a Derived app could add: the Starter has none to forbid
export const deleteMyDataFn = createServerFn({ method: "POST" })
  .middleware([authMiddleware, forbidImpersonation, transactionMiddleware])
  .handler(({ context: { tx, session } }) => deleteData(tx, session.user.id));
```

Check: none, held by review.
