#!/usr/bin/env bash
# Fails unless the Example's migration is the last one and the only one named
# `_example` (docs/starter/migrations.md). Run by .github/workflows/starter.yml.
set -euo pipefail
export LC_ALL=C

cd "$(dirname "$0")/../../netlify/database/migrations"
migrations=(*/)
migrations=("${migrations[@]%/}")
examples=(*_example/)
examples=("${examples[@]%/}")
last=${migrations[-1]}

if [ "${#examples[@]}" -ne 1 ] || [ "${examples[0]}" != "$last" ]; then
  {
    echo "The Example's migration must be the last one, and the only one named *_example."
    echo "Migrations, in order:"
    printf '  %s\n' "${migrations[@]}"
    echo "Regenerate them as docs/starter/migrations.md says."
  } >&2
  exit 1
fi
