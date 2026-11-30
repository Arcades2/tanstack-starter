# Every target wraps docker compose, so the host needs only Docker, make and
# git, and CI calls the same targets. A target that runs project code calls
# one package.json script; install, dev, down and shell drive pnpm or compose.
# rulesets is the exception: it runs on the host and needs gh, logged in.
COMPOSE = docker compose
# CI passes through when set, so tools see they run on GitHub Actions.
RUN = $(COMPOSE) run --rm --no-deps -e CI app

.PHONY: install dev down shell build lint format typecheck test test-e2e rulesets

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

test:
	$(RUN) pnpm test

# Builds for production, serves the build and drives the browsers of the
# playwright service.
test-e2e:
	$(COMPOSE) up --detach --wait playwright
	$(RUN) pnpm test:e2e

rulesets:
	./scripts/rulesets.sh
