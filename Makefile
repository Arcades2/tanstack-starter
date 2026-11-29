# Every target wraps docker compose and runs one package.json script, so the
# host needs only Docker, make and git, and CI calls the same targets.
COMPOSE = docker compose
RUN = $(COMPOSE) run --rm --no-deps app

.PHONY: install dev down shell build lint format typecheck

install:
	$(RUN) pnpm install --frozen-lockfile

dev: install
	$(COMPOSE) up --remove-orphans

down:
	$(COMPOSE) down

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
