# Every target wraps docker compose, so the host needs only Docker, make and
# git, and CI calls the same targets. A target that runs project code calls
# one package.json script; install, dev, down and shell drive pnpm or compose.
# rulesets is the exception: it runs on the host and needs gh, logged in.
COMPOSE = docker compose
# CI passes through when set, so tools see they run on GitHub Actions.
RUN = $(COMPOSE) run --rm --no-deps -e CI app
# The same, with the db service started and healthy first.
RUN_DB = $(COMPOSE) run --rm -e CI app

.PHONY: install dev down shell build lint format typecheck test test-unit test-e2e db-generate db-migrate db-seed reset rulesets derive

install:
	$(RUN) pnpm install --frozen-lockfile

dev: install
	$(COMPOSE) up --remove-orphans

down:
	$(COMPOSE) --profile '*' down

shell:
	$(RUN) bash

build:
	$(RUN) pnpm build

lint:
	$(RUN) pnpm lint

format:
	$(RUN) pnpm format

typecheck:
	$(RUN) pnpm typecheck

# Unit and integration tests; integration tests run on the db service.
test:
	$(RUN_DB) pnpm test

test-unit:
	$(RUN) pnpm test:unit

# Builds for production, serves the build on its own database and drives the
# browsers of the playwright service. Emails land in Mailpit.
test-e2e:
	$(COMPOSE) up --detach --wait playwright
	$(RUN_DB) pnpm test:e2e

# Regenerates better-auth's tables, then writes a migration for whatever the
# schema changed. Never `drizzle-kit push`.
db-generate:
	$(RUN) pnpm db:generate

db-migrate:
	$(RUN_DB) pnpm db:migrate

# Fills the local database with an admin (admin@example.com, "admin
# password") and made-up users. Needs an empty database: `make reset` first.
db-seed:
	$(RUN_DB) pnpm db:seed

# Drops the local database and replays every migration.
reset:
	$(RUN_DB) pnpm db:reset

rulesets:
	./scripts/rulesets.sh

# Turns the template into an app: run it from the skill setup-derived-app.
derive:
	$(RUN) node scripts/starter/derive.ts "$(NAME)" "$(SITE)"
