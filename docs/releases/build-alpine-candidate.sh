#!/usr/bin/env bash
set -euo pipefail

if [[ $# != 2 ]]; then
  printf 'Usage: bash %s VERIFIED_DOCKER_ARCHIVE NEW_OUTPUT_DIRECTORY\n' "$0" >&2
  exit 2
fi

archive=$(realpath -- "$1")
base_hash=ea3be3141fef52532201a442544ac42eee5c1afba240833615eb341072ce0815
base_id=sha256:d7a268b3f679dfd7d07b92a12b4f564b8fac599dd2bb5ac837c25d0a4b404402
source_revision=e6a7bcadc6b2b33958400e712ddcd041246b02d1
repository=https://dl-cdn.alpinelinux.org/alpine/v3.24/main
base=neoworx-hyperlevel:verified-e6a7bca-alpine-base
candidate=neoworx-hyperlevel:english-e6a7bca-alpine-r32
packages=(busybox=1.37.0-r32 busybox-binsh=1.37.0-r32 ssl_client=1.37.0-r32
  libcrypto3=3.5.10-r0 libssl3=3.5.10-r0)

printf '%s  %s\n' "$base_hash" "$archive" | sha256sum -c -
umask 077
mkdir -- "$2"
cd -- "$2"
mkdir -p context/apk
docker version > docker-version.txt
docker buildx version > buildx-version.txt
docker image load --input "$archive" | tee base-load.log
docker image inspect "$base_id" > base-inspect.json
jq -e --arg id "$base_id" --arg rev "$source_revision" \
  '.[0] | .Id == $id and .Os == "linux" and .Architecture == "amd64" and .Config.Labels["org.opencontainers.image.revision"] == $rev' \
  base-inspect.json >/dev/null
docker image tag "$base_id" "$base"

printf '%s\n' "$repository" > alpine-repository.txt
printf '%s\n' "${packages[@]}" > context/apk/packages.lock
docker run --rm --platform linux/amd64 --user 0:0 --entrypoint /bin/sh \
  --mount "type=bind,source=$PWD/context/apk,target=/release-apks" \
  "$base_id" -ec '
    repository=$1
    shift
    printf "%s\n" "$repository" >/tmp/release-repositories
    apk --repositories-file /tmp/release-repositories --no-cache --timeout 30 \
      fetch --from repositories --output /release-apks "$@"
    cd /release-apks
    for package in "$@"; do test -f "${package/=/\-}.apk"; done
    apk --repositories-file /dev/null --no-network verify ./*.apk
  ' sh "$repository" "${packages[@]}" 2>&1 | tee apk-fetch-and-verify.log
(cd context/apk && sha256sum ./*.apk packages.lock > SHA256SUMS)

cat > context/Dockerfile <<'DOCKERFILE'
# syntax=docker/dockerfile:1.7@sha256:a57df69d0ea827fb7266491f2813635de6f17269be881f696fbfdf2d83dda33e
ARG BASE_IMAGE=neoworx-hyperlevel:verified-e6a7bca-alpine-base
FROM ${BASE_IMAGE}
RUN --mount=type=bind,source=apk,target=/release-apks,readonly \
    set -eu; \
    cd /release-apks; \
    sha256sum -c SHA256SUMS; \
    apk --repositories-file /dev/null --no-network verify ./*.apk; \
    apk --repositories-file /dev/null --no-network --no-cache add --upgrade ./*.apk; \
    apk --repositories-file /dev/null --no-network list --installed > /tmp/release-apk-list; \
    for package in $(cat packages.lock); do \
      grep -F "${package/=/\-} x86_64 " /tmp/release-apk-list; \
    done; \
    rm /tmp/release-apk-list
DOCKERFILE

docker buildx build --builder default --platform linux/amd64 --pull=false --network=none \
  --load --progress=plain --iidfile candidate-id.txt --tag "$candidate" context \
  2>&1 | tee build.log
candidate_id=$(cat candidate-id.txt)
docker image inspect "$candidate_id" > candidate-inspect.json
jq -s -e '
  .[0][0] as $base | .[1][0] as $candidate |
  $base.Id != $candidate.Id and $base.Os == $candidate.Os and
  $base.Architecture == $candidate.Architecture and
  $base.Config == $candidate.Config and
  $candidate.RootFS.Layers[:-1] == $base.RootFS.Layers
' base-inspect.json candidate-inspect.json >/dev/null

fingerprint=$(cat <<'NODE'
const fs = require('node:fs');
const crypto = require('node:crypto');
const digest = crypto.createHash('sha256');
function add(path) {
  const stat = fs.lstatSync(path);
  let contents = '';
  if (stat.isFile()) contents = crypto.hash('sha256', fs.readFileSync(path));
  if (stat.isSymbolicLink()) contents = fs.readlinkSync(path);
  digest.update(JSON.stringify([path, stat.mode, stat.uid, stat.gid, contents]) + '\n');
  if (stat.isDirectory()) for (const entry of fs.readdirSync(path).sort()) add(`${path}/${entry}`);
}
for (const path of ['/app', process.execPath, '/usr/local/bin/docker-entrypoint.sh']) add(path);
console.log(digest.digest('hex'));
NODE
)

for variant in base candidate; do
  image=$base_id
  if [[ $variant == candidate ]]; then image=$candidate_id; fi
  docker run --rm --network none --entrypoint node "$image" -e "$fingerprint" > "$variant-payload.sha256"
  docker run --rm --network none --entrypoint apk "$image" --repositories-file /dev/null \
    --no-network list --installed | cut -d' ' -f1 | LC_ALL=C sort > "$variant-packages.txt"
done
cmp base-payload.sha256 candidate-payload.sha256
for package in "${packages[@]}"; do
  grep -Fx -- "${package/=/-}" candidate-packages.txt >/dev/null
done
comm -3 base-packages.txt candidate-packages.txt > apk-changes.txt
test "$(wc -l < apk-changes.txt)" -eq "$((${#packages[@]} * 2))"

docker run --rm --network none --entrypoint node "$candidate_id" -p \
  'JSON.stringify({node:process.version,openssl:process.versions.openssl,sharedOpenSSL:process.config.variables.node_shared_openssl,quicBuiltIn:require("node:module").isBuiltin("node:quic")})' \
  > node-runtime.json
docker image save --platform linux/amd64 --output candidate.docker.tar "$candidate"
sha256sum candidate.docker.tar context/Dockerfile context/apk/SHA256SUMS > build-artifacts.sha256
printf 'Local image %s built. Complete the scan and staging gates before assigning release status.\n' "$candidate_id"
