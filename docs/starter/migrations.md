# The Starter's migrations

The Starter keeps two migrations: the Core's, `<timestamp>_core`, then the
Example's, `<timestamp>_example`, always last.

Why: `setup-derived-app` deletes the Example's migration, and what is left
must be the Core's schema, whole and in order.

Check: `scripts/starter/example-migration.sh`, run by
`.github/workflows/starter.yml`: the Example's migration is the last one, and
the only one of its name.

## Changing the Example's tables

Delete the folder of the Example's migration, then generate it again, in
`make shell`:

```sh
pnpm exec drizzle-kit generate --name example
```

## Changing the Core's tables

If better-auth's configuration changed, run `make db-generate` first: it
rewrites `src/platform/db/schema/auth.ts`. Then delete the folders of both
migrations, the one `make db-generate` wrote included, and generate the two
again, in `make shell`:

```sh
pnpm exec drizzle-kit generate --dialect postgresql \
  --schema src/platform/db/schema/auth.ts \
  --out netlify/database/migrations --name core
pnpm exec drizzle-kit generate --name example
```

`--schema` names the Core's schema files, only `auth.ts` today: without it,
the Example's tables land in the Core's migration. The two other flags repeat
`drizzle.config.ts`, which drizzle-kit does not read when they are given.

## After either change

`make reset` replays both migrations locally, then `make test`.

This is the one exception to "never regenerate a migration production has
applied" (`docs/conventions/platform.md`): the Starter's databases hold only
made-up data. One that applied the old files refuses the new ones. If
production did, reset its database in Netlify first: a branch's database is a
copy of it, and would get the old files back. Then delete the database of each
deployed branch that did, the open Epic's and `release/*`'s included
(`docs/conventions/platform.md`).
