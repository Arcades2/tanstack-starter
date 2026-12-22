#!/usr/bin/env bash
# Creates the tag and the GitHub Release of package.json's version, unless the
# Release exists or the version is 0.0.0, never released. Run by .github/workflows/starter.yml on each push to main;
# needs gh, jq, GH_TOKEN, GITHUB_REPOSITORY and GITHUB_SHA.
set -euo pipefail

tag="v$(jq -er .version package.json)"
if [ "$tag" = v0.0.0 ]; then
  echo "0.0.0 is not a release: bump the version in package.json"
  exit 0
fi

# Lists every release rather than viewing one: a failed call must stop the
# script, not pass for a missing release.
releases=$(gh api --paginate "repos/$GITHUB_REPOSITORY/releases" --jq '.[].tag_name')
if grep -qxF "$tag" <<<"$releases"; then
  echo "$tag is already released"
  exit 0
fi

notes=$(gh api "repos/$GITHUB_REPOSITORY/releases/generate-notes" \
  -f tag_name="$tag" -f target_commitish="$GITHUB_SHA" --jq .body)

# .github/release.yml cannot fold a category, so the Dependencies one is
# folded here.
awk '
  /^### Dependencies$/ {
    print "<details>\n<summary>Dependencies</summary>\n"
    in_dependencies = 1
    next
  }
  in_dependencies && /^(##|\*\*Full Changelog)/ {
    print "</details>\n"
    in_dependencies = 0
  }
  { print }
  END { if (in_dependencies) print "\n</details>" }
' <<<"$notes" |
  gh release create "$tag" --repo "$GITHUB_REPOSITORY" --target "$GITHUB_SHA" \
    --title "$tag" --notes-file -
