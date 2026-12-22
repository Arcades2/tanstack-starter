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
2. Merge it into `main` with a merge commit.
3. The push to `main` runs `.github/workflows/starter.yml`. Once an app is
   derived from that commit and verified (`docs/starter/derivation.md`),
   `scripts/starter/release.sh` creates the tag `v<version>` and its
   GitHub Release, unless that version is already released.
4. Merge `main` back into `dev` with a merge commit.

A hotfix bumps the patch in its own PR into `main`; steps 3 and 4 are the
same, and `main` is also merged back into the open `release/*`.

If the `release` job failed, run it again from the Actions tab. A merge that
forgot the bump releases nothing: bump in a hotfix.
