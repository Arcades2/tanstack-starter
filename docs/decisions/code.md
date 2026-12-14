# Code decisions

Why the code does what its names cannot say, by file.

- `scripts/checks/messages.ts`: every message key is flat snake_case with
  a prefix (`auth_sign_in_title`), and every locale has exactly the keys of
  the base locale. Run by `make lint`.
- `scripts/checks/versions.ts`: versions declared in two places agree: the
  Node of the Dockerfile image and of `netlify.toml`, and the Playwright
  image of `docker-compose.yml` and `@playwright/test`. Run by `make lint`.
