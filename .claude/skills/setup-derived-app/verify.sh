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

# Taken out first: MSW's `http.post`, an e2e helper, and src/paraglide, which
# is generated. An uppercase POST alone is an HTTP method.
example='([Pp]ost|[Cc]omment)(s|ed|er|ing)?([^a-z]|$)|(POST|COMMENT)S?_|[Ss]pam'
if grep -rnE --exclude-dir=paraglide "$example" src e2e messages |
  sed -E 's/http\.post|postToAuth//g' | grep -E "$example"; then
  echo "The lines above still speak of the Example." >&2
  exit 1
fi
echo "Verified: nothing of the Example is left."
