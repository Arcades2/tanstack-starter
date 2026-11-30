# Dev and CI image. Netlify builds the deployed app itself, on the Node
# version of netlify.toml, which must stay equal to this one.
FROM node:24.22.3-bookworm-slim@sha256:873f586f3794f52281bd039bf02c048a0be08fde619338f9941bad1eb6b34530

ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0

RUN corepack enable

# The Netlify Vite plugin runs Edge Functions in dev on a Deno it finds on
# PATH, else on the newest Deno it downloads. Deno 2.9.6 dropped the
# `--allow-scripts` flag of `deno eval` that @netlify/edge-functions-dev
# passes, so pin the last version that accepts it.
COPY --from=denoland/deno:bin-2.9.5@sha256:0d1262facd139e815217c001945eb822c7a78584cf660142c34a6b53effec1aa /deno /usr/local/bin/deno

USER node
WORKDIR /app

# Fetch the pnpm version that package.json pins, and its native binary, so
# containers start offline.
COPY --chown=node:node package.json ./
RUN corepack install && pnpm --version
