# Alpine package remediation and verification

**Production NO-GO.** The verified Linux/amd64 application image still has **0 critical and 7 high** Trivy findings. Its OCI manifest is `sha256:76f432b48cb1795fe624913b736337df3f79dac41e43780073466ff1cdcafdf2`. The final Alpine-patched image has no digest yet. [Immutable manifest](neoworx-english-remediated-candidate.json) · [Full scan](evidence/2026-12-03-remediation/candidate-trivy.json)

## Network access

On 3 December 2026 the Cloud proxy refused the official `https://dl-cdn.alpinelinux.org/alpine/v3.24/main/x86_64/APKINDEX.tar.gz` request with `curl` exit 56, `http=000` and `connect=403`. The TLS connection to Alpine did not start. The script loaded and verified the exact base, and its in-container `apk fetch` then exited 5 with HTTP 403. The Cloud Environment request to allow only `dl-cdn.alpinelinux.org` alongside the existing package-manager preset returned `INVALID_ARGUMENT` and “The published configuration does not allow this network access.” No external release builder with the retained local archive was configured. The repository's regular Docker CI checks a working-tree build. Its separate manual Docker workflow publishes `:edge`. [APK fetch log](evidence/2026-12-03-remediation/alpine-final-apk-fetch.log) · [CI workflow](../../.github/workflows/ci.yml) · [Publishing workflow](../../.github/workflows/docker.yml)

## Authorised build

Use an owner-authorised, disposable Linux/amd64 host with local Docker Engine 29, the default Docker Buildx driver, Bash, `jq` and the normal HTTPS path to the official Alpine stable CDN and the pinned Dockerfile frontend. Transfer the retained `candidate.docker.tar`, corresponding `source.tar.gz` and rollback archive privately from the release workspace. Verify their manifest checksums. The build input is the original Docker archive whose SHA-256 is `ea3be3141fef52532201a442544ac42eee5c1afba240833615eb341072ce0815`. Build the OS patch from that exact archive.

```bash
bash docs/releases/build-alpine-candidate.sh \
  /private/release-inputs/candidate.docker.tar /private/alpine-candidate
```

The [script](build-alpine-candidate.sh) verifies the loaded image config, platform and source label. It fetches and verifies these five signed `v3.24/main` APKs with the image's trusted Alpine keys. A single offline Docker build step verifies those files again and installs them together. Retain the generated Dockerfile, package pins, signed APKs, checksums, logs and image inspection. The script checks that only the five package versions changed and that `/app`, the entrypoint, the Node executable and runtime image configuration match the verified base. The local Docker archive is the only image output. [Alpine stable OpenSSL index](https://pkgs.alpinelinux.org/packages?arch=x86_64&branch=v3.24&name=openssl&repo=main) · [Alpine stable BusyBox shell package](https://pkgs.alpinelinux.org/package/v3.24/main/x86_64/busybox-binsh)

| Installed together | Current | Target | Findings addressed |
| --- | --- | --- | --- |
| `busybox`, `busybox-binsh`, `ssl_client` | `1.37.0-r31` | `1.37.0-r32` | CVE-2026-140044, three package occurrences |
| `libcrypto3`, `libssl3` | `3.5.9-r0` | `3.5.10-r0` | CVE-2026-107494 and CVE-2026-124709, four package occurrences |

If a revision has rotated out, review the available signed `v3.24/main` versions against the three advisories before changing the pins. Keep all three BusyBox packages at the same version and both OpenSSL packages at the same version. Verify the dependency transaction with the existing Alpine keys and TLS verification. Stop on a signature, checksum or dependency error.

## Manual GitHub Actions run

The [Alpine workflow](../../.github/workflows/neoworx-alpine-remediation.yml) is called by the already registered [CI workflow](../../.github/workflows/ci.yml) only for a manual dispatch with a handoff run ID. Select `neoworx/english-localisation` as the dispatch ref. GitHub requires a `workflow_dispatch` entry point on the default branch, which is why the workflow uses the existing CI entry point. [GitHub manual workflow documentation](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow)

1. From an authorised private repository, provide a successful Actions run with one unexpired artifact named `neoworx-verified-image-inputs`. Its root must contain `candidate.docker.tar` for `e6a7bca` and `rollback.docker.tar` for `fef7348`. Use the retained archives and verify these SHA-256 values before transferring them. The workflow has the same pins and verifies both again. App source provenance is read from the release manifest. The application source archive is not needed for the package-only build.

   | File | SHA-256 |
   | --- | --- |
   | `candidate.docker.tar` | `ea3be3141fef52532201a442544ac42eee5c1afba240833615eb341072ce0815` |
   | `rollback.docker.tar` | `52d255d6d4c6ee4a6fbd3e7fad40259e48a189d6e8ae854ffae79b4bfa236761` |

2. In GoHyperLevel, configure the `neoworx-alpine-review` Actions environment with required reviewers, prevention of self-review and deployment branch access limited to `neoworx/english-localisation`. Set `NEOWORX_HANDOFF_REPOSITORY` to the approved `owner/repo` and `NEOWORX_EVIDENCE_AGE_RECIPIENT` to the reviewers' verified `age1…` public key. Store `NEOWORX_HANDOFF_READ_TOKEN` as an environment secret, using an expiring fine-grained credential with Actions read access to that private repository alone. Keep the age private key outside GitHub Actions. Regular repository readers can download the encrypted artifact in this public repository. Reviewers need the private key to open it. [GitHub artifact access](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/download-workflow-artifacts)

3. Confirm access to a standard GitHub-hosted `ubuntu-24.04` x64 runner with at least two CPUs, 6 GiB RAM, 12 GiB free on the runner and Docker filesystems, platform-aware Docker image export, the default Docker Buildx driver, and matching Chrome and ChromeDriver. Confirm the private artifact is ready before setting `alpine_resources_confirmed=true`. The runtime preflight checks these resources and stops on a failed requirement. The job allows 45 minutes. The build requires HTTPS access to Alpine, official tool release downloads and the official Trivy database.

4. With repository write access, dispatch **CI** from the localisation branch using the private handoff run ID. A designated reviewer should approve the gated job after checking the selected commit, private artifact run and encryption recipient. Leave the handoff ID empty to run regular CI.

   ```bash
   gh workflow run ci.yml --repo walberts-dev/GoHyperLevel \
     --ref neoworx/english-localisation \
     -f alpine_handoff_run_id=PRIVATE_HANDOFF_RUN_ID \
     -f alpine_resources_confirmed=true
   ```

5. Open the resulting CI run and check its conclusion. Download the seven-day `neoworx-alpine-review-evidence` artifact and decrypt it in a protected local directory. The image and input archives stay on the disposable runner. The encrypted evidence includes the OCI identity, APK verification traces, CycloneDX and SPDX SBOMs, the complete Trivy report and gate outcomes. Staging checks run after a passing scan and use an internal Docker network with fictional data, bilingual Chrome, tenant and custom-role denials, disabled subscription endpoints, and separate-volume recovery. These checks complement the preserved native test evidence. [Staging checklist](#repeat-staging-on-the-new-config-digest)

   ```bash
   gh run download ACTIONS_RUN_ID --repo walberts-dev/GoHyperLevel \
     -n neoworx-alpine-review-evidence -D evidence-review
   age --decrypt -i /secure/reviewer-age-key.txt \
     -o evidence-review/evidence.tar.gz evidence-review/neoworx-alpine-evidence.tar.gz.age
   ```

## Record and scan the built image

Use verified installations of Trivy and Syft. Record their versions and binary checksums. Use an empty scan configuration, the current official Trivy vulnerability database and no ignored findings. Keep all output even if the severity gate fails. Run the following from the script's output directory in Bash.

```bash
set -euo pipefail
sha256sum -c build-artifacts.sha256
syft version > syft-version.txt
trivy --version > trivy-version.txt
sha256sum "$(command -v syft)" "$(command -v trivy)" > scanner-binaries.sha256

mkdir oci
tar -xf candidate.docker.tar -C oci oci-layout index.json blobs
jq -er '.manifests | if length == 1 and .[0].mediaType == "application/vnd.oci.image.manifest.v1+json"
        then .[0].digest else error("expected one OCI image manifest") end' \
  oci/index.json > oci-manifest-digest.txt
manifest="oci/blobs/sha256/$(sed 's/^sha256://' oci-manifest-digest.txt)"
jq -e --arg id "$(cat candidate-id.txt)" '.config.digest == $id' "$manifest"
(
  cd oci/blobs/sha256
  for blob in *; do printf '%s  %s\n' "$blob" "$blob"; done | sha256sum -c -
) > oci-blob-verification.txt
config="oci/blobs/sha256/$(sed 's/^sha256://' candidate-id.txt)"
jq -r '.rootfs.diff_ids[]' "$config" > expected-diff-ids.txt
jq -r '.layers[] | [.mediaType, .digest] | @tsv' "$manifest" > oci-layers.txt
while IFS=$'\t' read -r media digest; do
  layer="oci/blobs/sha256/${digest#sha256:}"
  case "$media" in
    application/vnd.oci.image.layer.v1.tar+gzip) gzip -dc "$layer" ;;
    application/vnd.oci.image.layer.v1.tar) cat "$layer" ;;
    *) printf 'Unexpected layer media type %s\n' "$media" >&2; exit 1 ;;
  esac | sha256sum | cut -d' ' -f1 | sed 's/^/sha256:/'
done < oci-layers.txt > actual-diff-ids.txt
cmp expected-diff-ids.txt actual-diff-ids.txt
tar -C oci -cf candidate.oci.tar oci-layout index.json blobs

syft "docker-archive:$PWD/candidate.docker.tar" \
  -o cyclonedx-json=candidate.cdx.json -o spdx-json=candidate.spdx.json
while IFS='=' read -r name version; do
  jq -e --arg name "$name" --arg version "$version" \
    'any(.components[]; .name == $name and .version == $version and (.purl | startswith("pkg:apk/")))' \
    candidate.cdx.json >/dev/null
done < context/apk/packages.lock

printf '{}\n' > trivy-config.yaml
trivy --config trivy-config.yaml --cache-dir "$PWD/trivy-cache" image --download-db-only \
  --db-repository ghcr.io/aquasecurity/trivy-db:2
cp trivy-cache/db/metadata.json trivy-db-metadata.json
trivy --config trivy-config.yaml --cache-dir "$PWD/trivy-cache" image \
  --skip-db-update --scanners vuln --pkg-types os,library --list-all-pkgs \
  --severity UNKNOWN,LOW,MEDIUM,HIGH,CRITICAL --ignorefile /dev/null \
  --input candidate.docker.tar --format json --output candidate-trivy.json
jq -e 'any(.Results[]; .Type == "alpine" and (.Packages | length > 0)) and
       any(.Results[]; .Type == "node-pkg" and (.Packages | length > 0))' candidate-trivy.json
jq '[.Results[]?.Vulnerabilities[]?] | group_by(.Severity) |
    map({key: .[0].Severity, value: length}) | from_entries' \
  candidate-trivy.json > severity-counts.json
sha256sum candidate.oci.tar candidate.cdx.json candidate.spdx.json candidate-trivy.json \
  trivy-db-metadata.json severity-counts.json > scan-artifacts.sha256
jq -e '(.CRITICAL // 0) == 0 and (.HIGH // 0) == 0' severity-counts.json
```

Check `node-runtime.json` independently of the APK inventory. The currently verified Node binary reports bundled OpenSSL `3.5.9`, `node_shared_openssl=false`, and no `node:quic` built-in. Installing the shared APK libraries leaves that binary intact. Verify the bundled build and applicable upstream advisories; an APK scan alone does not validate the embedded OpenSSL. Retain the unchanged AGPL application source archive (`e3de8abdd917b89824fe042c39933e73caddfc99a869a10e8d11e4917b47050a`) and matching Alpine package build references, notices and corresponding source for any later authorised distribution.

## Repeat staging on the new config digest

- [ ] Use a fresh Compose project, `CANDIDATE_IMAGE` set to the new local config ID, loopback binding, actual outbound isolation and fictional data in a separate volume. Validate Compose, start with `--no-build --pull never`, and verify strict `/healthz`, `/api/version` and app process UID 1000. [Staging Compose](../../deploy/examples/neoworx-staging/compose.yaml)
- [ ] Verify authentication, valid session persistence, portal routes, agency and custom-role permissions, and cross-account read, write and delete denials. On the pinned source, run `npm test -- --maxWorkers=1 --no-file-parallelism <test-file>` separately for each of `tests/tenant-isolation.test.ts`, `tests/cloud-isolation.test.ts`, `tests/privacy-coverage.test.ts` and `tests/mcp-sweep.test.ts`. Retain the complete logs.
- [ ] Repeat English and German Chromium checks, including default English for new profiles, explicit German, saved settings across restart, Agency administration, MCP, Agent templates and the public portal.
- [ ] Require `PGHL_SUBSCRIPTION_SIGNIN=off`, `PGHL_HOSTED=1`, no `PGHL_CHATGPT_SIGNIN_APPROVED` and `bridge_enabled=false` in the fictional fixture. Verify `off_env` and HTTP 403 for both ChatGPT start and bridge pairing. Repeat after restart and rollback.
- [ ] Take the native snapshot and a stopped full-volume backup. Add a fictional marker, stop the candidate, load the retained `fef7348` image by verified config digest, and start it against the same staging volume. Check health, auth, saved language and both fixtures. Restore the backup to a different empty volume, check SQLite `integrity_check`, and verify the earlier data and preference with the post-backup marker absent. Record timings and stop the disposable services. [Rollback and restore](neoworx-english-staging.md#backup-and-rollback-procedure)
- [ ] Preserve the full application result of **6,040 passed, 0 failed, 8 skipped** for `e6a7bca`. If application code or its dependencies change, repeat the unfiltered full run. [Full suite](evidence/2026-12-03-remediation/test-summary.json)
- [ ] Record the new OCI manifest, Docker config ID, archive and source hashes, signed package inputs, SBOMs, full scan and stage outcomes in the release register. Keep the original findings and manifest evidence. Assign release status only when the changed image passes the applicable gates.
