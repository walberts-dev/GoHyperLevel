# syntax=docker/dockerfile:1.7@sha256:a57df69d0ea827fb7266491f2813635de6f17269be881f696fbfdf2d83dda33e
# HyperLevel – production image: small Alpine runtime, app runs as a non-root user, data on the /data volume.
#
#   docker build -t gohigh .
#   docker run -d -p 4700:4700 -v gohigh-data:/data -e PGHL_BASE_URL=https://crm.example.com gohigh
#
# The build stage runs once on the build machine's own architecture: its output (compiled server, web
# bundle, pure-JavaScript runtime dependencies) is the same for every CPU, so the multi-arch image
# (linux/amd64 + linux/arm64) needs no slow emulated npm install.

ARG NODE_VERSION=22

FROM --platform=$BUILDPLATFORM node:22.23.5-bookworm-slim@sha256:be979e5523c76fa4d5ca4ebd3099078f220aa47ec39c48ad5b5df9314debd6eb AS build
WORKDIR /app
ENV CI=true
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm --mount=type=secret,id=proxy_ca,required=true NODE_EXTRA_CA_CERTS=/run/secrets/proxy_ca npm ci --no-audit --no-fund
COPY . .
RUN --mount=type=secret,id=proxy_ca,required=true export NODE_EXTRA_CA_CERTS=/run/secrets/proxy_ca; npm run build \
 && node scripts/check-licenses.mjs --texts dist-web/THIRD_PARTY_LICENSES.txt \
 && npm prune --omit=dev --no-audit --no-fund \
 && rm -rf node_modules/.cache
# Assemble the application separately from the build tools and sources.
RUN mkdir /runtime-app \
 && cp -a package.json node_modules dist-server dist-web docs README.md README.de.md LICENSE NOTICE CHANGELOG.md bridge /runtime-app/ \
 && cp scripts/docker-start.mjs /runtime-app/

FROM node:22.23.5-alpine@sha256:1314fb30ec37592d5845e5a160d522c0e680972aa534549940b8d73bde88481a AS runtime-base
# The server and its operational CLIs run directly on Node. Keep build tooling out of
# the delivered filesystem and image layers, including npm's transitive dependencies.
RUN rm -rf /usr/local/lib/node_modules /opt/yarn* \
 && rm -f /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack /usr/local/bin/yarn /usr/local/bin/yarnpkg \
 && mkdir -p /data && chown node:node /data

FROM scratch AS runtime
COPY --from=runtime-base / /
LABEL org.opencontainers.image.title="HyperLevel" \
      org.opencontainers.image.description="The open-source, self-hosted alternative to GoHighLevel and HubSpot" \
      org.opencontainers.image.licenses="AGPL-3.0-only" \
      org.opencontainers.image.source="https://github.com/BAISESYSTEMS/GoHyperLevel"
ENV NODE_ENV=production \
    PGHL_DATA_DIR=/data \
    PGHL_BEHIND_PROXY=1 \
    PORT=4700
WORKDIR /app
# The app runs as the image's unprivileged "node" user (uid 1000). docker-start.mjs starts as root only to
# hand /data to that user (volumes and platform disks are often root-owned) and then drops privileges
# before the server loads; `docker run --user 1000:1000` skips that step entirely.
COPY --from=build /runtime-app/ ./
VOLUME /data
EXPOSE 4700
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||4700)+'/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
STOPSIGNAL SIGTERM
ENTRYPOINT ["docker-entrypoint.sh"]
CMD ["node", "--no-warnings", "docker-start.mjs"]
