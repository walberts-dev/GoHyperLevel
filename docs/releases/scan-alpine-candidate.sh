#!/usr/bin/env bash
set -euo pipefail

build=$(realpath -- "${1:?expected the build output directory}")
evidence=$(realpath -- "${2:?expected the evidence directory}")
umask 077
cd -- "$build"
sha256sum -c build-artifacts.sha256
mkdir scanners oci

download_scanner() {
  local name=$1 url=$2 digest=$3
  curl --fail --silent --show-error --location --proto '=https' --proto-redir '=https' \
    --retry 2 --connect-timeout 15 --max-time 180 --output "scanners/$name.tar.gz" "$url"
  printf '%s  %s\n' "$digest" "scanners/$name.tar.gz" | sha256sum -c -
  tar -xOzf "scanners/$name.tar.gz" "$name" > "scanners/$name"
  chmod 700 "scanners/$name"
}

download_scanner syft https://github.com/anchore/syft/releases/download/v1.57.2/syft_1.57.2_linux_amd64.tar.gz \
  ad92bd3ec1b94a3df01d4d0aec199afa9c42b72e86da436ff5f837914d32706b
download_scanner trivy https://github.com/aquasecurity/trivy/releases/download/v0.77.0/trivy_0.77.0_Linux-64bit.tar.gz \
  c9504e6ff8184b91e8e7266c84ad8538f76347f1e5488e07cb083855883cd9a6
scanners/syft version > "$evidence/syft-version.txt"
scanners/trivy --version > "$evidence/trivy-version.txt"
sha256sum scanners/{syft,trivy,syft.tar.gz,trivy.tar.gz} > "$evidence/scanner-binaries.sha256"

tar -xf candidate.docker.tar -C oci oci-layout index.json blobs
manifest_digest=$(jq -er '.manifests | if length == 1 and .[0].mediaType == "application/vnd.oci.image.manifest.v1+json"
                         then .[0].digest else error("expected one OCI image manifest") end' oci/index.json)
manifest="oci/blobs/sha256/${manifest_digest#sha256:}"
config_digest=$(cat candidate-id.txt)
config="oci/blobs/sha256/${config_digest#sha256:}"
source=e6a7bcadc6b2b33958400e712ddcd041246b02d1
jq -e --arg id "$config_digest" '.config.digest == $id' "$manifest"
jq -e --arg source "$source" '.os == "linux" and .architecture == "amd64" and
      .config.Labels["org.opencontainers.image.revision"] == $source' "$config"
(cd oci/blobs/sha256; for blob in *; do printf '%s  %s\n' "$blob" "$blob"; done | sha256sum -c -) \
  > "$evidence/oci-blob-verification.txt"
jq -r '.rootfs.diff_ids[]' "$config" > "$evidence/expected-diff-ids.txt"
jq -r '.layers[] | [.mediaType, .digest] | @tsv' "$manifest" > oci-layers.tsv
while IFS=$'\t' read -r media digest; do
  layer="oci/blobs/sha256/${digest#sha256:}"
  case "$media" in
    application/vnd.oci.image.layer.v1.tar+gzip) gzip -dc "$layer" ;;
    application/vnd.oci.image.layer.v1.tar) cat "$layer" ;;
    *) printf 'Unexpected OCI layer media type %s\n' "$media" >&2; exit 1 ;;
  esac | sha256sum | cut -d' ' -f1 | sed 's/^/sha256:/'
done < oci-layers.tsv > "$evidence/actual-diff-ids.txt"
cmp "$evidence/expected-diff-ids.txt" "$evidence/actual-diff-ids.txt"
cp "$manifest" "$evidence/oci-manifest.json"
cp oci/index.json "$evidence/oci-index.json"
jq -n --arg manifest "$manifest_digest" --arg config "$config_digest" --arg source "$source" \
  --arg archive "$(sha256sum candidate.docker.tar | cut -d' ' -f1)" \
  '{platform:"linux/amd64", manifest_digest:$manifest, config_digest:$config,
    docker_archive_sha256:$archive, source_commit:$source, registry_digest:null}' > "$evidence/image-identity.json"

scanners/syft "docker-archive:$PWD/candidate.docker.tar" \
  -o "cyclonedx-json=$evidence/candidate.cdx.json" -o "spdx-json=$evidence/candidate.spdx.json"
while IFS='=' read -r name version; do
  jq -e --arg name "$name" --arg version "$version" \
    'any(.components[]; .name == $name and .version == $version and (.purl | startswith("pkg:apk/")))' \
    "$evidence/candidate.cdx.json" >/dev/null
done < context/apk/packages.lock

printf '{}\n' > trivy-config.yaml
trivy=(scanners/trivy --config trivy-config.yaml --cache-dir "$PWD/trivy-cache" image)
"${trivy[@]}" --download-db-only --db-repository ghcr.io/aquasecurity/trivy-db:2
cp trivy-cache/db/metadata.json "$evidence/trivy-db-metadata.json"
"${trivy[@]}" --skip-db-update --scanners vuln --pkg-types os,library --list-all-pkgs \
  --severity UNKNOWN,LOW,MEDIUM,HIGH,CRITICAL --ignore-unfixed=false --ignorefile /dev/null \
  --input candidate.docker.tar --format json --output "$evidence/candidate-trivy.json"
jq -e 'any(.Results[]; .Type == "alpine" and (.Packages | length > 0)) and
       any(.Results[]; .Type == "node-pkg" and (.Packages | length > 0))' "$evidence/candidate-trivy.json"
jq '[.Results[]?.Vulnerabilities[]?] | group_by(.Severity) |
    map({key: .[0].Severity, value: length}) | from_entries |
    {CRITICAL:0,HIGH:0,MEDIUM:0,LOW:0,UNKNOWN:0} + .' \
  "$evidence/candidate-trivy.json" > "$evidence/severity-counts.json"
(cd "$evidence"; sha256sum image-identity.json oci-manifest.json candidate.cdx.json candidate.spdx.json \
  candidate-trivy.json trivy-db-metadata.json severity-counts.json > scan-artifacts.sha256)
jq -e '.CRITICAL == 0 and .HIGH == 0' "$evidence/severity-counts.json"
