# Dependencies

Renovate (`renovate.json`) opens the update PRs, into `dev`, once a week. Its
Dependency Dashboard issue lists what is waiting. It reads its configuration
from the default branch: a change to `renovate.json` takes effect once it is
on `main`. `prHourlyLimit` is off: at the default of 2 PRs an hour, the weekly
window closes before most updates get theirs.

Deno only gets digest updates: Renovate cannot read a version in its
`bin-2.9.5` tag. Bump it by hand, once the reason in the `Dockerfile` is gone.

## A version is exact and 3 days old

Add a package with `pnpm add <pkg>` in `make shell`. Pin images and actions by
digest, with the version next to it.

Why: an exact version makes an update a reviewed diff, and most compromised
releases are pulled within days.

```yaml
- uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
```

Check: `savePrefix` and `minimumReleaseAge` in `pnpm-workspace.yaml`, for npm
packages; `config:best-practices` applies the same 3 days to Renovate's npm
updates.

## Only updates CI can vouch for merge alone

Renovate merges a PR by itself, once `ci` passes, for:

- minor and patch updates of `devDependencies` and Mailpit;
- digests and pins of images and actions.

A human merges the rest: majors, `dependencies`, and every update of Node,
Postgres, Drizzle and better-auth, their `devDependencies` and digests
included. A new package of Postgres, Drizzle or better-auth goes in the last
`packageRules` entry, which wins over the ones above it; one of Node goes in
the node group.

Why: a broken tool, build tools included, fails the build or a test. A change
in a library's behaviour, or in what holds data and sessions, can pass both.

```json
{
  "matchPackageNames": ["postgres", "drizzle-orm", "better-auth", …],
  "automerge": false
}
```

A group merges alone only if each of its updates may: a new Playwright
version does not, since its image is no development dependency.

Check: none, held by review.

## Versions that must agree move in one PR

Put them in one group of `packageRules`, whatever file declares them:

- **node**: the `Dockerfile` image, `NODE_VERSION` in `netlify.toml` and
  `@types/node`. Read as Node versions, so only LTS majors come up;
- **playwright**: `@playwright/test` and the browsers' image.

Why: apart, a PR for one side of a pair fails `make lint`, and types of
another major describe an API the runtime lacks. The sources of a group may
publish days apart, so a PR may start with one of them and fail until the
other joins.

```json
{
  "matchPackageNames": ["@playwright/test", "mcr.microsoft.com/playwright"],
  "groupName": "playwright"
}
```

Check: `scripts/checks/versions.ts`, for the Dockerfile and `netlify.toml`,
and for Playwright. `@types/node` is not checked.

## Setting up a repo

Install the [Renovate app](https://github.com/apps/renovate) on the repo, then
allow auto-merge, which `platformAutomerge` relies on.

Why: GitHub then merges the PR as soon as `ci` passes, without waiting for
Renovate's next run.

```sh
gh repo edit --enable-auto-merge
```
