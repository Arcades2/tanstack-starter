#!/usr/bin/env bash
# Derives an app from a throwaway copy of the Starter, as the skill
# setup-derived-app does, and fails unless its verification passes
# (docs/starter/derivation.md). Run by .github/workflows/starter.yml.
set -euo pipefail

starter=$(cd "$(dirname "$0")/../.." && pwd)
# The copy reuses the Starter's image and services instead of building its own.
export COMPOSE_PROJECT_NAME=${COMPOSE_PROJECT_NAME:-$(basename "$starter")}
derive=(make derive NAME=derived-app SITE=derived-site)

copy=$(mktemp -d)
trap 'rm -rf "$copy" || true' EXIT

cd "$starter"
git ls-files -z --cached --others --exclude-standard |
  while IFS= read -r -d '' file; do
    if [ -e "$file" ]; then printf '%s\0' "$file"; fi
  done | tar --null --files-from=- --create | tar --extract --directory "$copy"
if [ -d node_modules/.pnpm-store ]; then
  mkdir "$copy/node_modules"
  cp -r node_modules/.pnpm-store "$copy/node_modules/"
fi
# The app container runs as uid 1000, which may not own the copy.
chmod -R a+rwX "$copy"

cd "$copy"
git init --quiet
make install
cp scripts/starter/derive.ts Makefile .git/
"${derive[@]}"

mkdir -p scripts/starter
cp .git/derive.ts scripts/starter/
cp Makefile .git/Makefile.derived
cp .git/Makefile .
before=$(git add --all && git write-tree)
if "${derive[@]}"; then
  echo "derive.ts ran on an app that is already derived." >&2
  exit 1
fi
if [ "$(git add --all && git write-tree)" != "$before" ]; then
  echo "derive.ts refused an app already derived, but changed it." >&2
  exit 1
fi
rm -r scripts/starter
cp .git/Makefile.derived Makefile

.claude/skills/setup-derived-app/verify.sh
