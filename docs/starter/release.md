# Releasing the Starter

A release tells the Derived apps what to port by hand: each line of its notes
is a PR, whose diff is the change to port.

## Version

`version` in `package.json`, semver:

- **major**: a convention changes, and an app that follows it has to rework
  its code;
- **minor**: the Core gains a capability;
- **patch**: a fix, or dependency updates.

Dependency updates alone do not call for a release.

## Labels

`.github/release.yml` groups the notes by the label of each PR:

| Label          | Category              |
| -------------- | --------------------- |
| `breaking`     | Breaking changes      |
| `capability`   | Capabilities          |
| `fix`          | Fixes                 |
| `dependencies` | Dependencies, folded  |
| none           | left out of the notes |

Put one on an Epic's PR into `dev`, on a PR that goes to `dev` alone, and on a
fix's into `release/*` or `main`; Renovate puts `dependencies` on its own.
Never put one on a ticket's PR into its Epic, whose line stands for it, nor on
a PR that only moves commits: `release/*` into `main`, `main` back into `dev`
or `release/*`.

A PR whose label was forgotten is missing from the notes without a word: before
merging a release, check the labels of the PRs merged since the last one.

## Steps

1. Cut `release/<version>` from `dev`, and bump `version` there.
2. Try it in pre-production (below). A fix is a PR into `release/<version>`,
   which deploys again once merged.
3. Merge it into `main` with a merge commit.
4. The push to `main` runs `.github/workflows/starter.yml`. Once an app is
   derived from that commit and verified (`docs/starter/derivation.md`),
   `scripts/starter/release.sh` creates the tag `v<version>` and its
   GitHub Release, unless that version is already released.
5. Merge `main` back into `dev` with a merge commit.
6. Delete the release's database.

A hotfix bumps the patch in its own PR into `main`; steps 4 and 5 are the
same, and `main` is also merged back into the open `release/*`.

If the `release` job failed, run it again from the Actions tab. A merge that
forgot the bump releases nothing: bump in a hotfix.

## Pre-production

Pushing `release/<version>` deploys it on its own database branch, never on
production's (`docs/conventions/platform.md`, which also says how to delete
that database). `release/1.2.0` is
https://release-1-2-0--tanstackstarter.netlify.app.

1. Check that the branch's deploy is published: a failed migration fails it.
2. Open the URL, and a page that reads the database.

If the deploy fails with `has been removed after being applied`, a migration
was regenerated: follow "After either change" in `docs/starter/migrations.md`,
then deploy the branch again.

The branch deploys context has its own `BETTER_AUTH_SECRET` and no
`RESEND_API_KEY`: no email leaves pre-production, so an account created there
cannot confirm its address. Only accounts copied from production can sign in.
