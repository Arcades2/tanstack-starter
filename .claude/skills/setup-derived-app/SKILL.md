---

name: setup-derived-app
description: "Turn a repo just created from the tanstack-starter template into an app: delete the Example, name the app, verify it, protect its branches."
---

This repo was created from the **Starter**. It still holds the **Example** (the blog: posts and comments) and what only the Starter needs. These steps leave the **Core**, under the app's own name. Without an agent, follow them by hand: every command runs from the root of the repo, on `main`.

**Guard**: when `docs/starter/` or `src/domain/posts/` is missing, the app is already derived. Stop, change nothing.

## 1. Ask for the names

- the app's name, in kebab-case (`cafe-de-toulouse`);
- the name of its Netlify site, in kebab-case. `main` will require the check `netlify/<site>/deploy-preview`: with a wrong name, no PR into `main` can merge.

Done when both are known.

## 2. Delete the Example

```sh
make install
make derive NAME=<app-name> SITE=<netlify-site>
```

It changes nothing unless every edit applies. It deletes or edits each place the Example or the Starter shows:

- the Example's files: `src/` and `e2e/` paths that name a post or a comment (Features, components, routes, emails, schema tables, tests and factories), the spam check, and its seed;
- its migration, the last one;
- its traces in the Core: sidebar link, permissions, MSW handler and flag, i18n keys, the Biome rule that kept the Core apart from it;
- its traces in the docs: `docs/decisions/` entries of deleted files, `AGENTS.md` lines, `## Blog` in the glossary. The snippets of `docs/conventions/` stay: they show the form to follow;
- what only the Starter needs: `docs/starter/`, `scripts/starter/`, `make derive`, `starter.yml`, `starter.json`, `.github/release.yml`;
- the names: `package.json` (version `0.1.0`), `README.md` (with the Starter's version), `AGENTS.md`, `GLOSSARY.md`, `src/lib/site-config.ts`, the Netlify check of `.github/rulesets/main.json`.

Done when it prints `<app-name> is derived`.

## 3. Describe the app

Write `ui_meta_description` in each `messages/<locale>.json`: one sentence on what the app does, shown by search engines and link previews.

Set `timeZone` in `src/lib/site-config.ts` to the app's own: what is cached until midnight expires then.

Done when no locale's sentence mentions tanstack-starter, and the time zone is the app's.

## 4. Verify

```sh
.claude/skills/setup-derived-app/verify.sh
```

It builds the app, runs every test, lints, typechecks, and looks for what is left of the Example. Fix what it reports and run it again.

Done when it prints `Verified`.

## 5. Commit and push

Commit everything on `main` without this skill, whose files stay on disk until the last step. Push, then create `dev`:

```sh
git add --all
git rm -r --cached --quiet .claude/skills/setup-derived-app
git commit -m "feat: derive the app from tanstack-starter"
git push origin main
git push origin main:dev
```

Done when both branches are on GitHub.

## 6. Protect the branches

Only now, because the rulesets refuse a direct push to `main` and `dev`. Needs `gh`, logged in as an admin of the repo.

```sh
make rulesets
```

Done when it prints one line per file of `.github/rulesets/`.

## 7. Delete this skill and hand over

Delete `.claude/skills/setup-derived-app/`, which the repo no longer tracks, then invite the user to run `/setup-matt-pocock-skills`: it creates the triage labels. Tell them to set up pre-production on Netlify: `docs/conventions/platform.md`, "Pre-production never touches production's database".

Done when `git status` is clean and the user has the invitation and the Netlify setup to do.
