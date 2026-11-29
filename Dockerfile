# Dev and CI image. Netlify builds the deployed app itself, on the Node
# version of netlify.toml, which must stay equal to this one.
FROM node:24.22.3-bookworm-slim@sha256:873f586f3794f52281bd039bf02c048a0be08fde619338f9941bad1eb6b34530

ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0

RUN corepack enable

USER node
WORKDIR /app

# Fetch the pnpm version that package.json pins, and its native binary, so
# containers start offline.
COPY --chown=node:node package.json ./
RUN corepack install && pnpm --version
