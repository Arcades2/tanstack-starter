# tanstack-starter

TanStack Start app. Docker, make and git are the only host requirements: every
command runs in the `app` container through `make`.

## Commands

- `make dev`: install dependencies, then start the app on http://localhost:3000 with Postgres
- `make down`: stop the containers
- `make install`: install dependencies from the lockfile
- `make lint`: Biome (lint and format check), as CI runs it
- `make format`: apply Biome's fixes
- `make typecheck`: TypeScript
- `make build`: production build for Netlify
- `make shell`: a shell in the `app` container

Add a dependency inside the container (`make shell`, then `pnpm add <pkg>`):
versions are pinned exactly and must be ~3 days old (`pnpm-workspace.yaml`).

## Conventions

Read the file of each zone you touch, before writing code there.

- `docs/conventions/routes.md`: when adding or moving a file in `src/routes/`

## Agent skills

### Issue tracker

Issues are tracked in GitHub Issues (Arcades2/tanstack-starter) using the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Uses the five default labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
