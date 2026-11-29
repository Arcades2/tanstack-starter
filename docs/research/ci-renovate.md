# Research: CI and Renovate platform facts

Input for the grilling ticket "CI et Renovate : jobs, protection des branches et mises à jour"
([#25](https://github.com/Arcades2/tanstack-starter/issues/25)).
Facts only, read from primary sources on 2026-11-29. Each fact cites its source.
"Not found" means no primary source was found for the claim; it is not a "no".
Config snippets marked **sketch** are derived from the cited docs and have not been run.

Target context: public template repo on a personal GitHub Free account, TanStack Start app on
Netlify, pnpm pinned through `package.json` `packageManager`, Dockerfile on
`node:24.x.y-bookworm-slim@sha256:…`, docker-compose with Postgres, Mailpit and a Playwright
service on `mcr.microsoft.com/playwright`, Node version in `netlify.toml`, protected `dev` and `main`.

## 1. Renovate: detection and grouping

### Native detection

| File / field | Native manager | Source |
| --- | --- | --- |
| Dockerfile `FROM image:tag@sha256:…` | `dockerfile` (files matching `(^\|/\|\.)([Dd]ocker\|[Cc]ontainer)file$` and `(^\|/)([Dd]ocker\|[Cc]ontainer)file[^/]*$`). Renovate keeps the tag next to the digest (`FROM node:14.15.1@sha256:…`) and updates both. | [dockerfile manager](https://docs.renovatebot.com/modules/manager/dockerfile/), [Docker: digest pinning/updating](https://docs.renovatebot.com/docker/#digest-pinning) |
| docker-compose `image:` | `docker-compose` (files matching `(^\|/)(?:docker-)?compose[^/]*\.ya?ml$`), docker datasource | [docker-compose manager](https://docs.renovatebot.com/modules/manager/docker-compose/) |
| `package.json` `packageManager` | `npm` manager, depType `packageManager`. The source splits `name@range`, so `pnpm@10.x.y` becomes dependency `pnpm`. `devEngines.packageManager` is also extracted. | [npm manager depTypes](https://docs.renovatebot.com/modules/manager/npm/), [extract source](https://github.com/renovatebot/renovate/blob/main/lib/modules/manager/npm/extract/common/package-file.ts) |
| `netlify.toml` `NODE_VERSION` | **Not native.** The manager list has no Netlify manager, and the Node.js page lists only `engines`, `devEngines.runtime`, `volta`, `.nvmrc`, `.node-version`, `.tool-versions`, mise files and `.travis.yml`. | [managers list](https://docs.renovatebot.com/modules/manager/), [Node.js page](https://docs.renovatebot.com/node/) |

### Docker tag behaviour relevant here

- Suffixes count as compatibility markers: `1.2.0-alpine` → `1.2.1-alpine`, never to `1.2.1` or
  another suffix. So `24.x.y-bookworm-slim` stays on `-bookworm-slim`.
  [Docker: version compatibility](https://docs.renovatebot.com/docker/#version-compatibility)
- `config:recommended` → `workarounds:all` → `workarounds:nodeDockerVersioning`. This preset applies
  `versioning: node` (LTS-aware) to docker images named `node`, with
  `versionCompatibility: ^(?<version>[^-]+)(?<compatibility>-.*)?$`, which keeps the suffix.
  [workarounds preset source](https://github.com/renovatebot/renovate/blob/main/lib/config/presets/internal/workarounds.preset.ts),
  [node versioning](https://docs.renovatebot.com/modules/versioning/node/)
- Node versioning: "A new major release is not treated as stable immediately; it becomes stable once
  its release line reaches LTS." [node versioning](https://docs.renovatebot.com/modules/versioning/node/)
- Renovate keeps the precision of a tag: `1.1` gets `1.2`, never `1.2.0`.
  [Docker: preservation of version precision](https://docs.renovatebot.com/docker/#preservation-of-version-precision)
- The docker versioning parser strips a version prefix before parsing, so it can read the Playwright
  tags `v1.x.y-noble`. The tag after the first `-` is the compatibility suffix.
  [docker versioning source](https://github.com/renovatebot/renovate/blob/main/lib/modules/versioning/docker/index.ts),
  [docker versioning](https://docs.renovatebot.com/modules/versioning/docker/)

### `customManagers` (regex) for `netlify.toml`

- Required fields: `customType`, `managerFilePatterns`, `matchStrings`. The match must yield
  `currentValue`, `depName` or `packageName`, and `datasource`, either as named capture groups or
  through `*Template` fields. Versioning defaults to `semver-coerced`, so set it explicitly. Use
  `{{{ }}}` in templates. The regex engine is RE2 (no lookahead, no backreferences), and matches run
  on the whole file, so `^`/`$` mean start and end of file.
  [customManagers](https://docs.renovatebot.com/configuration-options/#custommanagers),
  [regex manager](https://docs.renovatebot.com/modules/manager/regex/)
- The `node-version` datasource (`https://nodejs.org/dist`) has release timestamps.
  [Minimum Release Age: registries](https://docs.renovatebot.com/key-concepts/minimum-release-age/#which-registries-support-release-timestamps)

**Sketch** (for `[build.environment] NODE_VERSION = "24.11.1"`):

```json
{
  "customManagers": [
    {
      "customType": "regex",
      "description": "Node.js version in netlify.toml",
      "managerFilePatterns": ["/(^|/)netlify\\.toml$/"],
      "matchStrings": ["NODE_VERSION\\s*=\\s*\"(?<currentValue>[^\"]+)\""],
      "depNameTemplate": "node",
      "datasourceTemplate": "node-version",
      "versioningTemplate": "node"
    }
  ]
}
```

Another option uses `datasourceTemplate: "docker"` with `depNameTemplate: "node"`, which reads the
same Docker Hub tags as the Dockerfile. With no suffix in the value, the compatibility rule keeps it
on the plain `24.x.y` tags. This follows from the Docker compatibility rule above; it has not been tested.

### Grouping

- All updates that share a `groupName` go into one branch/PR. `groupName` is free text, set in a
  `packageRules` entry. `matchDepNames` matches `depName`, and `matchPackageNames` matches `packageName`.
  "Replacement updates will never be grouped." [groupName](https://docs.renovatebot.com/configuration-options/#groupname),
  [matchDepNames](https://docs.renovatebot.com/configuration-options/#packagerulesmatchdepnames)
- `group:nodeJs` (part of `group:recommended`, and so of `config:recommended`) matches datasources
  `docker` and `node-version` with package name `/(?:^|/)node$/`. It sets only
  `commitMessageTopic: "Node.js"` and no `groupName`, so it does not merge PRs by itself.
  `group:nodeJsWithTypes` sets `groupName: "Node.js"` for those matchers plus `@types/node`.
  [group preset source](https://github.com/renovatebot/renovate/blob/main/lib/config/presets/internal/group.preset.ts)
- `group:monorepos` (in `config:recommended`) groups packages from known monorepos. `playwright` is
  listed with source URL `https://github.com/microsoft/playwright`. Whether the
  `mcr.microsoft.com/playwright` docker dependency joins that group: **not found** (it depends on the
  docker dependency's source URL, which was not checked).
  [monorepo list](https://github.com/renovatebot/renovate/blob/main/lib/data/monorepo.json)
- Docs warning: grouping makes it more likely that a branch breaks, and holds back the other updates
  until all of them pass. [Noise reduction](https://docs.renovatebot.com/noise-reduction/)

**Sketch**:

```json
{
  "packageRules": [
    {
      "groupName": "Node.js",
      "matchDatasources": ["docker", "node-version"],
      "matchPackageNames": ["node"]
    },
    {
      "groupName": "Playwright",
      "matchPackageNames": ["@playwright/test", "mcr.microsoft.com/playwright"]
    }
  ]
}
```

### Keeping two datasources on the same version

- **Not found**: no Renovate option ties the version of one dependency to another one, such as "set
  `NODE_VERSION` to whatever the docker `node` tag resolves to". Grouping only puts updates that are
  looked up separately into one PR. Each dependency gets its own newest version from its own
  datasource and versioning.
  (Searched: [configuration options](https://docs.renovatebot.com/configuration-options/),
  [noise reduction](https://docs.renovatebot.com/noise-reduction/).)
- What the docs support: give both dependencies the same `depName` (`node`), datasource family
  and versioning, so their lookups should agree. Each update in the group can still differ if a
  release exists in one source and not the other (for example a Docker Hub tag published later
  than nodejs.org/dist). The docs do not state this outcome; it follows from separate lookups.
- `minimumReleaseAge` is checked per version and per datasource (see section 2), so two sources with
  different timestamps can each pass at a different time.

## 2. Renovate: release age, automerge, branches, presets, hosting

### `minimumReleaseAge`

- Renovate waits that long after each version's release before it suggests the update. It used to be
  called `stabilityDays`. It adds a `renovate/stability-days` status check, which stays pending until
  the age has passed. [minimumReleaseAge](https://docs.renovatebot.com/configuration-options/#minimumreleaseage)
- Combined with `automerge`, it creates PRs at once but merges them only after the age has passed.
  [minimumReleaseAge](https://docs.renovatebot.com/configuration-options/#minimumreleaseage)
- `internalChecksFilter` defaults to `strict`: no branch is created until the check passes, and
  pending updates are listed on the Dependency Dashboard. The docs recommend `strict`.
  [Minimum Release Age](https://docs.renovatebot.com/key-concepts/minimum-release-age/),
  [internalChecksFilter](https://docs.renovatebot.com/configuration-options/#internalchecksfilter)
- Release timestamps: Docker Hub ✅, npm ✅, node-version ✅, github-tags/releases ✅,
  **docker on other registries (not Docker Hub) ❌**, GHCR ❌, Quay ❌.
  `mcr.microsoft.com/playwright` is not on Docker Hub, so under the default
  `minimumReleaseAgeBehaviour=timestamp-required` its updates are **held indefinitely**. Use
  `timestamp-optional` for that package to raise them without an age check.
  [registries table](https://docs.renovatebot.com/key-concepts/minimum-release-age/#which-registries-support-release-timestamps),
  [minimumReleaseAgeBehaviour](https://docs.renovatebot.com/configuration-options/#minimumreleaseagebehaviour)
- Digest updates on Docker Hub are aged against `tag_last_pushed`, so "re-pushing an existing tag
  restarts the delay". `pin` updates do not support the age check yet.
  [digest updates](https://docs.renovatebot.com/key-concepts/minimum-release-age/#digest-updates)
- The docs recommend also setting the release age in the package manager (pnpm), because transitive
  dependencies that the lockfile pulls in skip Renovate's check. With the experimental
  `minimumReleaseAgePackageManagerSync`, Renovate can pass the value to pnpm.
  [Minimum Release Age FAQ](https://docs.renovatebot.com/key-concepts/minimum-release-age/)

### Automerge

- `automerge` defaults to `false`. `automergeType` is `pr` (default), `branch`, `pr-comment` or `label`.
  [automergeType](https://docs.renovatebot.com/configuration-options/#automergetype)
- `branch`: Renovate pushes the branch commit straight to the base branch once it is up to date
  and green, and opens a PR only if tests fail or stay pending (default 25 h). CI must run on
  `renovate/**` branches. "If you have configured your project to require Pull Requests before
  merging, it means that branch automerging is not possible." Required reviews also block automerge.
  [Automerge key concepts](https://docs.renovatebot.com/key-concepts/automerge/)
- `platformAutomerge` defaults to `true`. It uses GitHub's native auto-merge for `automergeType=pr`,
  and falls back to Renovate's own merge if native auto-merge is not available. Warning: without
  "Require status checks before merging", GitHub may merge PRs before tests start or after they
  fail. [platformAutomerge](https://docs.renovatebot.com/configuration-options/#platformautomerge)
- Renovate automerges only one branch per target branch per run, and only when it is up to date.
  [Automerge key concepts](https://docs.renovatebot.com/key-concepts/automerge/)
- With no tests, automerge needs `ignoreTests: true`.
  [Automerge key concepts](https://docs.renovatebot.com/key-concepts/automerge/#absence-of-tests)
- Required reviews: Renovate cannot automerge until a review happens. Options: a bypass in branch
  protection, or the `renovate-approve` helper apps (Mend app only).
  [Required Pull Request reviews](https://docs.renovatebot.com/key-concepts/automerge/#required-pull-request-reviews)
- `automergeStrategy` (`auto`, `fast-forward`, `merge-commit`, `rebase`, `squash`) also applies to
  platform automerge. If the platform does not support the chosen strategy, Renovate stops automerging.
  [automergeStrategy](https://docs.renovatebot.com/configuration-options/#automergestrategy)

### Base branches, schedule, dashboard

- `baseBranchPatterns` (formerly `baseBranches`): by default Renovate processes only the default
  branch. `["dev"]` processes only `dev`. Regexes and `$default` are accepted.
  [baseBranchPatterns](https://docs.renovatebot.com/configuration-options/#basebranchpatterns)
- `schedule`: Cron syntax (Later syntax is deprecated), with `*` as the minutes field (hour
  granularity). It only allows a time window and does not trigger a run. Allow at least 3-4 hours.
  Related options: `timezone`, `automergeSchedule`, `updateNotScheduled`.
  [schedule](https://docs.renovatebot.com/configuration-options/#schedule)
- Dependency Dashboard: an issue listing pending, open and closed updates. You can force a
  suppressed or scheduled update from it. It is on by default through `config:recommended`
  (`:dependencyDashboard`). [dependencyDashboard](https://docs.renovatebot.com/configuration-options/#dependencydashboard)

### Presets

From [config.preset.ts](https://github.com/renovatebot/renovate/blob/main/lib/config/presets/internal/config.preset.ts):

- `config:recommended` = `:dependencyDashboard`, `:semanticPrefixFixDepsChoreOthers`,
  `:ignoreModulesAndTests`, `group:monorepos`, `group:recommended`,
  `mergeConfidence:age-confidence-badges`, `replacements:all`, `workarounds:all`, `security:php2shell`,
  changelog helpers. **It does not pin digests.**
- `config:best-practices` = `config:recommended` + `docker:pinDigests` + `helpers:pinGitHubActionDigests`
  + `:configMigration` + `:pinDevDependencies` + `abandonments:recommended` +
  `security:minimumReleaseAgeNpm` + `:maintainLockFilesWeekly`.
  - `docker:pinDigests`: `pinDigests: true` for the docker datasource (off for argocd, devcontainer,
    helmv3, pyenv). [docker preset source](https://github.com/renovatebot/renovate/blob/main/lib/config/presets/internal/docker.preset.ts)
  - `helpers:pinGitHubActionDigests`: `pinDigests: true` for depTypes `action`/`workflow`. Renovate
    keeps a version comment next to the SHA and updates the SHA from the tag. Actions pinned to a bare
    SHA with no version comment are skipped by default.
    [github-actions manager](https://docs.renovatebot.com/modules/manager/github-actions/)
  - `security:minimumReleaseAgeNpm`: `minimumReleaseAge: 3 days` for npm, and turns it off for update
    types that have no timestamps (lockFileMaintenance, replacement, pin, bump…).
    [security preset source](https://github.com/renovatebot/renovate/blob/main/lib/config/presets/internal/security.preset.ts)
  - `:maintainLockFilesWeekly`: lock file maintenance on, with `schedule:weekly`.
    [default preset source](https://github.com/renovatebot/renovate/blob/main/lib/config/presets/internal/default.preset.ts)

### Hosting

- Mend Renovate Community Cloud (the GitHub app) is **free**, "available for all across an unlimited
  number of public and private repositories". Limits: 1 concurrent job per org, runs every 4 hours
  plus webhooks, 30 min job timeout. OSI-licensed projects can ask for the Community (OSS) plan
  (more resources, Merge Confidence Workflows).
  [Mend-hosted overview](https://docs.renovatebot.com/mend-hosted/overview/)
- Self-hosted alternative: [`renovatebot/github-action`](https://github.com/renovatebot/github-action)
  ([running Renovate](https://docs.renovatebot.com/getting-started/running/)). Token: a classic PAT
  (`public_repo` scope is enough for public repos) or a GitHub App. Fine-grained PATs work with
  "some permission gaps" (Checks). With `GITHUB_TOKEN`, workflows on its PRs need manual approval.
  Updating workflow files needs a special token. Set a non-default `branchPrefix` so it does not
  clash with the Mend app. [github-action README](https://github.com/renovatebot/github-action#token)

## 3. GitHub: branch protection, rulesets, templates

- **Availability**: "Rulesets are available in public repositories with GitHub Free and GitHub Free
  for organizations". Protected branches are available the same way.
  [About rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets),
  [About protected branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches)
- Rulesets vs branch protection: several rulesets can apply at once, and when they overlap the
  strictest rule wins. A ruleset can be paused without deleting it. Anyone with read access can see
  rulesets. The bypass list takes roles (for example repository admin), teams or GitHub Apps.
  Limit: 75 rulesets per repo. [About rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets)
- **Require a pull request** (ruleset): every change goes through a PR, which "doesn't necessarily
  have to be approved". You can set a required number of approvals, dismiss stale approvals,
  require approval of the last push, and require code owner review.
  [Available rules](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets)
- **Solo maintainer**: "Pull request authors cannot approve their own pull requests." Required
  approvals ≥ 1 therefore block a solo author unless they are on the bypass list.
  [Approving a PR with required reviews](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/reviewing-changes-in-pull-requests/approving-a-pull-request-with-required-reviews)
- **Allowed merge methods per branch** (ruleset, under "Require a pull request"): "you can require
  a merge type of merge, squash, or rebase. This means the targeted branches may only be merged
  based on the allowed type." If a method is off at repo level and required by the ruleset, merges
  are blocked. So `dev` and `main` can each have their own method.
  [Available rules](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets)
- **Required status checks**: strict (branch must be up to date; this is the default) or loose. A
  check can be required to come from a specific GitHub App.
  [Available rules](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets)
- **Linear history**: blocks merge commits. Requires squash or rebase merging to be enabled.
  [Available rules](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets)
- **Admin bypass (classic protection)**: by default, restrictions do not apply to admins. "Do not
  allow bypassing the above settings" applies them to admins too. In rulesets, bypass is explicit,
  through the bypass list.
  [About protected branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches)
- **Merge queue**: "available in any public repository owned by an organization, or in private
  repositories owned by organizations using GitHub Enterprise Cloud". So it is **not available on a
  personal-account repo**. Workflows need `on: merge_group`.
  [Managing a merge queue](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/configuring-pull-request-merges/managing-a-merge-queue)
- **Repo from template**: the new repo gets "the same directory structure, branches, and files", with
  a single commit (default branch only, or all branches). The docs do not say that rulesets, branch
  protection, Actions secrets or labels are copied: **not found** (nothing says they are copied).
  [Creating a repository from a template](https://docs.github.com/en/repositories/creating-and-managing-repositories/creating-a-repository-from-a-template)
- Rulesets can be **exported and imported as JSON** ("New ruleset" → "Import a ruleset"). This is
  one way to reuse them in repos made from the template.
  [Managing rulesets for a repository](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/managing-rulesets-for-a-repository#importing-a-ruleset)

## 4. GitHub Actions

### (a) docker compose vs `container:` vs `services:`

- `services:` creates fresh containers for each job and removes them when the job ends. When the job
  runs in a `container:`, services are reached by label as hostname (`postgres`) with no port mapping.
  When the job runs on the runner, they are reached on `localhost:<mapped port>`, so ports must be
  mapped. These features need a Linux (Ubuntu) runner. Services cannot be used in composite actions.
  [Docker service containers](https://docs.github.com/en/actions/tutorials/use-containerized-services/use-docker-service-containers),
  [PostgreSQL service containers](https://docs.github.com/en/actions/tutorials/use-containerized-services/create-postgresql-service-containers)
- `container:` runs every step of the job in that image. The default shell becomes `sh`, not `bash`.
  [Running jobs in a container](https://docs.github.com/en/actions/how-tos/write-workflows/choose-where-workflows-run/run-jobs-in-a-container)
- `docker compose` in a `run:` step: the Ubuntu 24.04 image ships Docker Compose 2.38.2,
  Buildx 0.39.1 and Docker 28.0.4 (versions at time of reading).
  [Ubuntu 24.04 runner image readme](https://github.com/actions/runner-images/blob/main/images/ubuntu/Ubuntu2404-Readme.md)
- GitHub docs that compare compose with `services:`: **not found**.

### (b) Caching

- pnpm store: `actions/setup-node` with `cache: 'pnpm'` (pnpm ≥ 6.10). pnpm must be installed first
  (for example with `pnpm/action-setup`). Automatic caching works only for npm; pnpm caching must be
  turned on by hand. [setup-node README](https://github.com/actions/setup-node#caching-global-packages-data),
  [advanced usage: pnpm](https://github.com/actions/setup-node/blob/main/docs/advanced-usage.md#caching-packages-data)
- `pnpm/action-setup`: `version` is optional when `package.json` declares pnpm in `packageManager`.
  `pnpm/setup` (pnpm v11+) can also install Node. [pnpm/action-setup README](https://github.com/pnpm/action-setup#version)
- Cache scope: a run can restore caches from its own branch, the default branch (`main`), and, for
  PRs, the base branch. PR caches are scoped to `refs/pull/…/merge`. Eviction happens after 7 days
  without access. Default size limit is 10 GB per repo.
  [Dependency caching reference](https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching)
- Docker layer cache `type=gha`: `cache-to: type=gha,mode=max` (default `mode=min`). Default
  `scope=buildkit`, and each build overwrites its scope, so give each image its own scope.
  `docker/build-push-action` provides the URL and token. Plain `docker buildx` in a `run:` step needs
  `ACTIONS_RESULTS_URL`/`ACTIONS_RUNTIME_TOKEN` (for example via `crazy-max/ghaction-github-runtime`).
  The default `docker` driver works only with the containerd image store. Only Cache API v2 is
  supported (Buildx ≥ 0.21 / BuildKit ≥ 0.20).
  [GHA cache backend](https://docs.docker.com/build/cache/backends/gha/),
  [Docker cache in GitHub Actions](https://docs.docker.com/build/ci/github-actions/cache/)
- BuildKit cache mounts (`RUN --mount=type=cache`) are not saved to the GHA cache by default
  (workaround: `reproducible-containers/buildkit-cache-dance`).
  [Docker cache in GitHub Actions](https://docs.docker.com/build/ci/github-actions/cache/)
- Compose: `build.cache_from` / `build.cache_to` take `type=TYPE[,KEY=VALUE]` (the example shows
  `type=gha`). Unsupported caches are ignored. [Compose build spec](https://docs.docker.com/reference/compose-file/build/)
- Bake reads a compose file and turns each service into a target. `cache_from`/`cache_to` map to
  `cache-from`/`cache-to`, and `x-bake` adds Bake-only fields.
  [Bake: compose file](https://docs.docker.com/build/bake/compose-file/)
- `docker compose build` with Bake: the docs describe it as opt-in with `COMPOSE_BAKE=true` (or the
  `plugins.compose.build` config). Whether newer Compose versions use it by default: **not found**.
  [Build dependent images](https://docs.docker.com/compose/how-tos/dependent-images/)

### (c) Playwright in CI

- Recommended GitHub Actions job: `container: { image: mcr.microsoft.com/playwright:v1.64.1-noble,
  options: --user 1001 }`. Set `workers: 1` on CI. **Caching browsers is not recommended**: restoring
  takes about as long as downloading, and OS dependencies cannot be cached. If you cache anyway, key
  on the Playwright version. [Playwright CI](https://playwright.dev/docs/ci)
- Image: tags `vX.Y.Z-noble` (24.04), `-jammy`, `-resolute` (26.04). Pin the version. If it does not
  match the project's Playwright version, browsers may not be found. The image does **not** include
  the Playwright package. Use `--ipc=host` (Chromium) and `--init`. It runs as root by default.
  [Playwright Docker](https://playwright.dev/docs/docker)

### (d) Required checks, path filters, aggregator job

- Checks that count as passing: `success`, `skipped`, `neutral`. They must report on the latest SHA.
  [Troubleshooting required status checks](https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/troubleshooting-required-status-checks)
- A **workflow** skipped by `paths`, a branch filter or a commit message leaves its required checks
  "Pending", which **blocks the merge** ("Avoid requiring workflows that can be skipped"). A **job**
  skipped by `if:` reports "Success". A job whose `needs` failed is skipped and "may not block
  merging". The docs say: "Use `always()` with `needs` for required checks that depend on other jobs."
  This is the basis of the aggregator pattern: one job with `needs: [all]` and `if: always()` that
  fails when any needed result is not success or skipped. The docs give no aggregator example.
  [Troubleshooting required status checks](https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/troubleshooting-required-status-checks#handling-skipped-but-required-checks)

### (e) concurrency, permissions, pinning

- `concurrency: { group: ci-${{ github.ref }}, cancel-in-progress: true }` cancels the run already
  in progress in the same group. `queue: max` (up to 100 pending runs) cannot be combined with
  `cancel-in-progress: true`. [Control workflow concurrency](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency)
- `permissions` at top level or per job. Once any permission is set, the unlisted ones become
  `none`. `permissions: {}` turns all of them off, and `read-all`/`write-all` are shortcuts.
  [Workflow syntax: permissions](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#permissions)
- Pinning: GitHub now says the strongest protection is a **workflow dependency lockfile**
  (`.github/workflows/actions.lock`, made by `gh actions-lock`, covers transitive actions). Pinning to
  a full-length commit SHA is the advice for repos that do not use a lockfile.
  [Secure use reference](https://docs.github.com/en/actions/reference/security/secure-use),
  [Workflow dependency lockfiles](https://docs.github.com/en/actions/concepts/security/workflow-dependency-lockfiles)
- A repo setting, "Require actions to be pinned to a full-length commit SHA", enforces pinning
  (reusable workflows can still use tags).
  [Managing GitHub Actions settings](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/enabling-features-for-your-repository/managing-github-actions-settings-for-a-repository)
- Whether Renovate supports `actions.lock`: **not found**.

## 5. Netlify

- Netlify sets **GitHub commit statuses** (with a link to the Deploy Preview) and **GitHub commit
  checks** (deploy summary in the Checks tab; this needs the Netlify GitHub App). Both are on by
  default for new GitHub-linked sites. A PR comment notification is also on by default.
  [Deploy notifications](https://docs.netlify.com/deploy/deploy-notifications/#github-commit-statuses)
- Exact check/status names, and Netlify docs on making them required in GitHub: **not found**.
  On the GitHub side, a required check "can be checks or statuses", from any source unless an app
  is pinned. [Available rules](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets)
- Deploy Previews are built by default for PRs against the production branch or a branch-deploy
  branch. Branch deploys must be turned on (per branch or for all branches) and get the URL
  `branch--site.netlify.app`. [Deploy overview](https://docs.netlify.com/deploy/deploy-overview/)
- Production: "By default, Netlify deploys your site's production branch after every merge to the
  production branch". This is Netlify's own Git integration and does not depend on GitHub Actions.
  [Deploy overview: production branch controls](https://docs.netlify.com/deploy/deploy-overview/#production-branch-controls)
- Gating on CI, as documented:
  - **Stop builds** (no builds at all: production, previews, branch deploys, hooks, API). The docs
    give the example "stop builds while you use a continuous integration tool to run validations
    and then activate builds after all validations are successful."
    [Stop or activate builds](https://docs.netlify.com/build/configure-builds/stop-or-activate-builds/)
  - **Lock deploys / stop auto publishing**: Netlify still builds but does not publish production.
    [Manage deploys: locked deploys](https://docs.netlify.com/deploy/manage-deploys/manage-deploys-overview/#locked-deploys)
  - **Build hooks**: POST to a unique URL, optional `trigger_branch`, `clear_cache`. Builds must be
    active. [Build hooks](https://docs.netlify.com/build/configure-builds/build-hooks/)
  - **CLI from CI**: `netlify deploy` (a draft by default) or `netlify deploy --prod`, with
    `NETLIFY_AUTH_TOKEN` and `NETLIFY_SITE_ID`. "A common use case … deploying prebuilt files to
    Netlify at the end of the CI tool tasks". Install the CLI as a dev dependency in CI.
    [CLI get started: manual deploys](https://docs.netlify.com/api-and-cli-guides/cli-guides/get-started-with-cli/#manual-deploys),
    [Create deploys](https://docs.netlify.com/deploy/create-deploys/)
  - `ignore` command in `netlify.toml` to skip builds. [Ignore builds](https://docs.netlify.com/build/configure-builds/ignore-builds/)
  - A native "wait for GitHub checks before deploying" option: **not found**.
- **Node version**: by default the build image's default version is used, and the site is pinned to
  it. You can override it in the UI, with a `NODE_VERSION` env var, or with a `.node-version` /
  `.nvmrc` file in the base directory. Values can be exact or a major (`24`), and are resolved by
  nvm. The env var and the files override the UI. The order between `NODE_VERSION` and the files:
  **not found**. [Manage dependencies: Node.js](https://docs.netlify.com/build/configure-builds/manage-dependencies/#node-js-and-javascript)
- `netlify.toml` settings override the UI. `environment = { NODE_VERSION = "…" }` is a documented
  example (under `[context.production]`). [File-based configuration](https://docs.netlify.com/build/configure-builds/file-based-configuration/)
- **pnpm**: used when `pnpm-lock.yaml` is in the base directory (Node ≥ 16.9). The version comes from
  `"packageManager": "pnpm@x.y.z"` through Corepack, and must be exact (no semver range). Without it,
  Netlify's default pnpm is used. `PNPM_FLAGS` passes flags. A `PNPM_VERSION` variable: **not found**.
  [Manage dependencies: pnpm](https://docs.netlify.com/build/configure-builds/manage-dependencies/#pnpm)

## 6. Release tooling

- **release-please**: "assumes you are using Conventional Commit messages". It parses git history and
  keeps a Release PR open. Merging it updates the changelog and `package.json`, tags, and creates a
  GitHub Release. "Both squash-merge and merge commits work with Release PRs". It "highly"
  recommends squash-merge, so the PR title becomes the parsed commit. `Release-As: x.y.z` in a
  commit body forces a version.
  [release-please README](https://github.com/googleapis/release-please#readme)
- release-please-action: `target-branch` (detected by default). It needs `contents`, `issues` and
  `pull-requests: write`, and possibly "Allow GitHub Actions to create and approve pull requests".
  Its README says PRs and tags created with `GITHUB_TOKEN` do not trigger workflows, and suggests a
  PAT so CI runs on Release PRs. [release-please-action README](https://github.com/googleapis/release-please-action#readme)
- Current GitHub docs refine that: events from `GITHUB_TOKEN` create no runs, **except**
  `workflow_dispatch`/`repository_dispatch`, and PR `opened`/`synchronize`/`reopened`. Those create
  runs in an **approval-required** state that a user with write access must approve. A GitHub App
  token or a PAT avoids the approval step.
  [Triggering a workflow from a workflow](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow)
- **Changesets** (v2 docs): a changeset is a Markdown file with YAML front matter in
  `.changeset/` (bump type + changelog entry), added with `pnpm changeset` and committed with the
  change. CI can require one per PR (`changeset status`), or the changeset bot can prompt for one
  without blocking. `changesets/action` keeps a "version" PR open. Apps work through a private
  `package.json` with `privatePackages: { version: true, tag: true }`.
  [Adding a changeset](https://github.com/changesets/changesets/blob/maintenance/v2/docs/adding-a-changeset.md),
  [Automating changesets](https://github.com/changesets/changesets/blob/maintenance/v2/docs/automating-changesets.md),
  [Versioning apps](https://github.com/changesets/changesets/blob/maintenance/v2/docs/versioning-apps.md).
  Note: the `main` branch of the repo is the Changesets v3 development branch.
- **GitHub auto-generated release notes**: list merged PRs, contributors, and a full-changelog
  link. `.github/release.yml` sets `changelog.exclude.labels/authors` and
  `changelog.categories[*].title/labels` (with `*` as catch-all) by **PR label**.
  [Automatically generated release notes](https://docs.github.com/en/repositories/releasing-projects-on-github/automatically-generated-release-notes)
- Tag + release from a workflow: `gh release create <tag> --generate-notes` creates the tag if it
  is missing (`--target` picks branch/commit, `--verify-tag` aborts if the tag is missing).
  [gh release create](https://cli.github.com/manual/gh_release_create).
  A documented recipe for "release when `package.json` version changes": **not found**.

## 7. Netlify: branch deploy patterns, context, database branches

- Branch deploys have three modes: **None**, **All** (every new branch except the production
  branch), or **"Let me add individual branches"**. Individual entries may name branches that do not
  exist yet. "To deploy all branches with a specific prefix, add an asterisk to the end of your
  branch name, e.g. `features/*`." So `release/*` is a documented form (prefix + trailing `*`).
  Other glob forms: **not found**.
  [Deploy overview: branch deploy controls](https://docs.netlify.com/deploy/deploy-overview/#branch-deploy-controls)
- `CONTEXT` env var: `production`, `deploy-preview`, `branch-deploy` or `dev`. A branch deploy builds
  with `CONTEXT=branch-deploy`. [Build environment variables](https://docs.netlify.com/build/configure-builds/environment-variables/)
- `netlify.toml`: `[context.branch-deploy]` applies to all branch deploys, and `[context.<branchname>]`
  is the most specific. Branch names with special characters are quoted (`[context."feat/branch"]`).
  [File-based configuration: deploy contexts](https://docs.netlify.com/build/configure-builds/file-based-configuration/#deploy-contexts)
- URL: `<branch>--<site>.netlify.app` (for example `staging--mysitename.netlify.app`), or
  `<branch>.<custom domain>` with Netlify DNS branch subdomains. How a `/` in the branch name
  (`release/1.2`) appears in the URL: **not found**.
  [Deploy overview: definitions](https://docs.netlify.com/deploy/deploy-overview/#definitions)
- Netlify Database branches: the docs say production deploys are "the only ones allowed to access
  the main database" and Deploy Previews "get their own database branch". Migrations run
  automatically on production deploys and Deploy Previews. **Branch deploys are not mentioned**.
  Whether they get a database branch: **not found**. The REST API has
  `POST /sites/{site_id}/database/branch` (body: `deploy_id`, optional `parent_branch_id`) to create
  a branch for a deploy.
  [Netlify Database](https://docs.netlify.com/build/data-and-storage/netlify-database/),
  [Migrations](https://docs.netlify.com/build/data-and-storage/netlify-database/migrations/),
  [Database API](https://docs.netlify.com/build/data-and-storage/netlify-database/api/)

## 8. GitHub rulesets: branch patterns, per-target merge methods, rebase for a solo maintainer

- Rulesets target branches with `fnmatch` patterns (include/exclude, several criteria per ruleset,
  plus "default branch"). `*` does not match `/`: `qa/*` matches `qa/x` but not `qa/foo/bar`. Use
  `qa/**/*` for any depth. Not supported: `\` quoting, `[^…]`, extglob.
  [Creating rulesets: fnmatch syntax](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/creating-rulesets-for-a-repository#using-fnmatch-syntax)
- Merge methods per target: the "Require a pull request" rule can restrict the allowed merge types
  (merge, squash, rebase) for the branches the ruleset targets. One ruleset per target
  (`feature/**/*` → squash, `dev` → rebase, `main` → merge) is therefore expressible. All three
  methods must stay enabled at repo level: "Merge methods set on the repository that conflict with
  the merge method rule will prevent merging." When rulesets overlap, the strictest one wins.
  [Available rules](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets),
  [About merge methods](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/configuring-pull-request-merges/about-merge-methods-on-github),
  [About rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets)
- Rebase and merge facts: it needs write permission and rebase merging allowed on the repo. It
  "always updates the committer information and creates new commit SHAs". It drops commits that
  were empty from the start. The resulting commits carry **no signature verification**, so a
  required-signatures rule blocks it (the workaround is a local rebase and push). Contributors may
  need to rebase locally and force-push before the button is available.
  [About merge methods: rebasing](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/configuring-pull-request-merges/about-merge-methods-on-github#rebasing-and-merging-your-commits)
- Strict status checks ("require branches to be up to date"): the PR head must be up to date with
  the base. The PR page offers **Update branch** (merge) or **Update with rebase**. This may not work
  when the PR head branch is itself protected.
  [Keeping your PR in sync](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/proposing-changes-to-your-work-with-pull-requests/keeping-your-pull-request-in-sync-with-the-base-branch)
- Solo maintainer: nothing in these pages ties rebase-merge or strict checks to a second person.
  The only person-related blocker found is required approvals ("Pull request authors cannot approve
  their own pull requests", section 3). Inference from the "new SHAs" fact (not stated by the docs):
  after rebase-merging `dev` into `main`, `main` holds commits with other SHAs than `dev`. The next
  `dev` → `main` PR would then be computed on diverged histories.

## 9. GitHub Actions `pull_request` branch filters

- For `pull_request`/`pull_request_target`, `branches` / `branches-ignore` filter on the branch the
  PR **targets** (base), matched against `refs/heads/<name>`. Both cannot be used on the same event.
  Use `branches` with `!` patterns to combine include and exclude. When combined with `paths`, both
  filters must match.
  [Workflow syntax: pull_request branches](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#onpull_requestpull_request_targetbranchesbranches-ignore)
- Glob syntax (different from rulesets' fnmatch): `*` does not match `/`, `**` matches anything,
  and `?`, `+`, `[]`, leading `!` are supported. Quote patterns that start with `*`, `[` or `!`.
  The docs' example uses `'releases/**'`. Valid example:
  `branches: [dev, main, 'release/**', 'feature/**']`.
  [Filter pattern cheat sheet](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#filter-pattern-cheat-sheet)
- Pitfall: a workflow skipped by a branch filter leaves its checks "Pending". A PR that requires
  them is blocked.
  [Workflow syntax: pull_request branches](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#onpull_requestpull_request_targetbranchesbranches-ignore)
