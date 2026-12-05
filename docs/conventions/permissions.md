# Permissions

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
are defined.
