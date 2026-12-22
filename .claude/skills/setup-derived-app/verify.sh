#!/usr/bin/env bash
# Passes when the app is a clean Core: it builds, its CI's targets pass and
# nothing of the Example is left in it. Run from the root of the repo.
set -euo pipefail

# First, since its production build regenerates src/routeTree.gen.ts.
make test-e2e
# Lint runs beside the others. Typecheck and tests both write src/paraglide,
# so they take turns.
make lint &
lint=$!
make typecheck
make test
wait "$lint"

# `http.post` is an MSW handler, not a Post; src/paraglide is generated.
if grep -rnE --exclude-dir=paraglide '([Pp]ost|[Cc]omment)(s|ed|er|ing)?([^a-z]|$)' src e2e messages |
  grep -vE 'http\.post|postToAuth'; then
  echo "The lines above still speak of the Example." >&2
  exit 1
fi
echo "Verified: nothing of the Example is left."
