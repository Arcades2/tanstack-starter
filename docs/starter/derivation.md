# Deriving an app

The skill `setup-derived-app` turns a repo created from the template into an
app. Two scripts do its work, so an agent, a human and CI all run the same:

- `scripts/starter/derive.ts` (`make derive NAME=… SITE=…`) deletes the Example
  and what only the Starter needs, and names the app. It stops before writing
  anything if one of its edits no longer matches.
- `.claude/skills/setup-derived-app/verify.sh` builds the app, runs its CI's
  targets and looks for what is left of the Example.

## When the Core meets the Example

The Example's files are found by their names (`post`, `comment`), so a new one
needs nothing. A Core file that mentions the Example (a sidebar link, a
permission) needs an edit in `derive.ts`; so does an Example file whose name
says neither. Keep the blog's words out of the Core's tests: `verify.sh`
reports them.

Why: the edits name Core files, and go stale when those change.

Check: `scripts/starter/check-derivation.sh`, run by
`.github/workflows/starter.yml` on every PR and before a release. It derives
an app from a throwaway copy, runs `verify.sh` in it, and checks that
`derive.ts` refuses to run twice. To run it locally:

```sh
./scripts/starter/check-derivation.sh
```

It uses the services of the local compose, so stop `make test` and
`make test-e2e` meanwhile, and run `make down` after it: the Playwright
service still points at the copy.
