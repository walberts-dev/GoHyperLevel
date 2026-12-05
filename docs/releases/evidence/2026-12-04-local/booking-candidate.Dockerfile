# syntax=docker/dockerfile:1.7
ARG RUNTIME_BASE=neoworx-hyperlevel:english-e6a7bca-alpine-r32-zlib

FROM --platform=$BUILDPLATFORM node:22-bookworm-slim AS build
WORKDIR /app
ENV CI=true
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund
COPY . .
RUN npm run build \
 && node scripts/check-licenses.mjs --texts dist-web/THIRD_PARTY_LICENSES.txt \
 && npm prune --omit=dev --no-audit --no-fund \
 && rm -rf node_modules/.cache
RUN mkdir /runtime-app \
 && cp -a package.json node_modules dist-server dist-web docs README.md README.de.md LICENSE NOTICE CHANGELOG.md bridge /runtime-app/ \
 && cp scripts/docker-start.mjs /runtime-app/

FROM ${RUNTIME_BASE}
LABEL org.opencontainers.image.title="HyperLevel" \
      org.opencontainers.image.description="The open-source, self-hosted alternative to GoHighLevel and HubSpot" \
      org.opencontainers.image.licenses="AGPL-3.0-only" \
      org.opencontainers.image.source="https://github.com/BAISESYSTEMS/GoHyperLevel"
ENV NODE_ENV=production \
    PGHL_DATA_DIR=/data \
    PGHL_BEHIND_PROXY=1 \
    PORT=4700
RUN rm -rf /app && mkdir /app
WORKDIR /app
COPY --from=build /runtime-app/ ./
