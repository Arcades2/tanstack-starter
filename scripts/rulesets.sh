#!/usr/bin/env bash
# Creates or updates the repo's branch rulesets from .github/rulesets/*.json.
# A file's name is its ruleset's name. Runs on the host: needs gh, logged in
# as a repo admin.
set -euo pipefail

for file in .github/rulesets/*.json; do
  name=$(basename "$file" .json)
  id=$(gh api 'repos/{owner}/{repo}/rulesets' \
    --jq ".[] | select(.name == \"$name\") | .id")
  if [ -n "$id" ]; then
    gh api --method PUT "repos/{owner}/{repo}/rulesets/$id" --input "$file" >/dev/null
    echo "updated $name"
  else
    gh api --method POST 'repos/{owner}/{repo}/rulesets' --input "$file" >/dev/null
    echo "created $name"
  fi
done
