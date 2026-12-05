# NeoWorx HyperLevel production deployment and rollback

**Current decision is NO-GO.** This is an operator runbook for a separately approved change window. Record the GO decision against an exact image and target before using the cutover commands. The Windows rehearsal used fictional data and Docker Desktop. Its recovery times are evidence for the rehearsal environment. [Release register](2026-12-04-windows-local-takeover.md) · [Node applicability and decision gates](2026-12-04-node-openssl-applicability.md)

## 1. Approve the release and recovery inputs

1. Record the release owner, approving operator, approved host and architecture, Compose project and file, `gohigh` service, private environment file, HTTPS base URL, ingress configuration, data mount and change window in the private change record. Classify the change as the first public launch or an upgrade of an existing instance. Confirm recovery point, recovery time and rollback decision authority for this window.
2. Close the Node advisory decision. The official 9 December 2026 Node.js announcement currently identifies only an unnamed HIGH issue affecting the 22.x, 24.x and 26.x release lines; its CVE, affected 22.x minor range, prerequisites and fixed Node 22 version remain unpublished as of 4 December. Record the eventual advisory identity or the authoritative applicability rationale before approval. Then record the approved application commit, image manifest and configuration digests, Docker archive SHA-256, signed package inputs, both SBOMs and current scan results. Require a fresh scan of that digest with zero unaccepted critical or high findings, and the staged health, browser, isolation, rollback and restore evidence for that exact image. Repeat the necessary checks after any image change. The [Windows evidence index](neoworx-english-windows-candidate.json) identifies the preserved `e6a7bca` candidate; the separately reviewed [booking-localisation candidate](neoworx-english-windows-booking-candidate.json) fixes the plain public-booking defect without replacing the preserved archive.
3. Confirm the approved ingress terminates TLS, forwards to the HTTP app only over a private Docker network or host loopback, overwrites client-supplied forwarding headers, and preserves the expected Host and protocol. Keep certificate validation enabled for outbound clients. Review any Node or OpenSSL overrides, custom trust or CRL configuration, client-certificate settings, and integration sidecars before applying the embedded-runtime decision.
4. Confirm least-privilege runtime settings, restrict administrative access, protect the environment file and backup keys, provision enough space for two app images and a full data backup, and confirm that strict health, error-rate, disk and backup alerts route to the operator. If this is a first launch, complete initial account setup over restricted operator ingress before opening the service. Confirm the intended cloud or self-hosted mode and the health of the integrations specifically approved for launch.
5. Establish the rollback target before changing anything. For an upgrade, retain and verify the **previously approved production image** and prior configuration, including architecture, runtime restrictions, image identity and compatibility with the release’s data changes. The recovered `fef7348` image verified the rollback mechanism using fictional data and still carries security findings from its earlier review. For a first launch, withdraw public ingress and stop the candidate if rollback is needed. Keep the data for operator review. [Earlier rollback image and scan](neoworx-english-candidate.json)

## 2. Import the approved image privately

Use the owner’s approved private transfer for the exact Docker archive and confirm the checksum out of band. Keep the archive and corresponding source with the release evidence. This procedure uses Docker’s local store.

```bash
set -euo pipefail
: "${CANDIDATE_ARCHIVE:?approved Docker-save archive path}"
: "${APPROVED_ARCHIVE_SHA256:?approved archive SHA-256}"
: "${APPROVED_MANIFEST:?approved OCI manifest digest}"
: "${APPROVED_CONFIG:?approved image config digest}"
: "${APPROVED_SOURCE:?approved full source revision}"
: "${LOCAL_RELEASE_TAG:?unique operator-owned image tag}"

printf '%s  %s\n' "$APPROVED_ARCHIVE_SHA256" "$CANDIDATE_ARCHIVE" | sha256sum -c -
manifest=$(tar -xOf "$CANDIDATE_ARCHIVE" index.json |
  jq -er '.manifests | select(length == 1) | .[0].digest')
test "$manifest" = "$APPROVED_MANIFEST"
tar -xOf "$CANDIDATE_ARCHIVE" "blobs/sha256/${manifest#sha256:}" |
  jq -e --arg config "$APPROVED_CONFIG" '.config.digest == $config' >/dev/null
archive_tags=$(tar -xOf "$CANDIDATE_ARCHIVE" manifest.json | jq -r '.[] | (.RepoTags // [])[]')
while IFS= read -r tag; do
  if [[ -n $tag ]] && docker image inspect "$tag" >/dev/null 2>&1; then
    existing_id=$(docker image inspect --format '{{.Id}}' "$tag")
    [[ $existing_id == "$APPROVED_MANIFEST" || $existing_id == "$APPROVED_CONFIG" ]]
  fi
done <<< "$archive_tags"
docker image load --input "$CANDIDATE_ARCHIVE"
if docker image inspect "$APPROVED_MANIFEST" >/dev/null 2>&1; then
  approved_local_id=$APPROVED_MANIFEST
else
  approved_local_id=$APPROVED_CONFIG
fi
docker image inspect "$approved_local_id" |
  jq -e --arg source "$APPROVED_SOURCE" '.[0] | .Os == "linux" and .Architecture == "amd64" and
    .Config.Labels["org.opencontainers.image.revision"] == $source' >/dev/null
if docker image inspect "$LOCAL_RELEASE_TAG" >/dev/null 2>&1; then
  test "$(docker image inspect --format '{{.Id}}' "$LOCAL_RELEASE_TAG")" = "$approved_local_id"
else
  docker image tag "$approved_local_id" "$LOCAL_RELEASE_TAG"
fi
```

Record `approved_local_id` alongside the expected manifest and config digests. An engine can resolve the local image by either the manifest or config digest. Verify the actual image recorded on the new container after cutover.

## 3. Verify configuration and preserve recovery data

Use the approved Compose file and environment. The repository uses `GOHIGH_IMAGE` and `gohigh`. A deployment with custom names needs an explicitly reviewed command mapping. Confirm `PGHL_DATA_DIR=/data`, `PGHL_BASE_URL` equals the approved HTTPS origin and `PGHL_BEHIND_PROXY=1` for the approved trusted proxy. For the container listener use `PGHL_HOST=0.0.0.0` with a private app port. Require `PGHL_SUBSCRIPTION_SIGNIN=off`, `PGHL_HOSTED=1`, omit `PGHL_CHATGPT_SIGNIN_APPROVED`, and confirm `bridge_enabled=false` in the persisted agency settings. Keep configuration and credentials in their existing protected store. [Repository Compose example](../../docker-compose.yml) · [Backups](../backups.md)

```bash
: "${COMPOSE_FILE:?approved Compose path}"
: "${PROJECT_NAME:?approved Compose project}"
: "${DEPLOY_ENV_FILE:?private Compose environment file}"
compose_release() {
  docker compose --env-file "$DEPLOY_ENV_FILE" --project-name "$PROJECT_NAME" -f "$COMPOSE_FILE" "$@"
}

GOHIGH_IMAGE="$LOCAL_RELEASE_TAG" compose_release config --quiet
GOHIGH_IMAGE="$LOCAL_RELEASE_TAG" compose_release config --format json |
  jq -e --arg image "$LOCAL_RELEASE_TAG" '.services.gohigh | .image == $image and
    .environment.PGHL_SUBSCRIPTION_SIGNIN == "off" and .environment.PGHL_HOSTED == "1" and
    ((.environment | has("PGHL_CHATGPT_SIGNIN_APPROVED")) | not)' >/dev/null
```

The `config` command emits a resolved configuration. Use the quiet check or the filtered pipeline above and keep any private diagnostics out of shared logs.

For an upgrade, check the current image and strict health, take a native snapshot (`POST /api/admin/backups`, authenticated as an operator), then place ingress in maintenance mode, drain active work and stop the app. Keep the existing mount in place. Stream a full backup from the stopped container into a new protected backup directory as shown below. Include uploads, database files and any SQLite WAL, `secret` and `data.key`. Preserve Linux ownership and modes. Check the archive hash, then restore and validate a copy on a separate volume. Verify `PRAGMA integrity_check`, expected records and uploads, and access to the original key material. Confirm a separately recoverable copy and the UTC recovery point. For a first launch, verify restore tooling on a disposable volume and confirm the target volume is the intended empty one.

```bash
: "${PRIOR_CONTAINER:?approved prior app container ID}"
: "${BACKUP_DIR:?new protected recovery directory}"
umask 077
test "$(docker inspect --format '{{.State.Running}}' "$PRIOR_CONTAINER")" = false
mkdir -- "$BACKUP_DIR"
docker cp -a "$PRIOR_CONTAINER:/data/." - > "$BACKUP_DIR/data.tar"
(cd "$BACKUP_DIR"; sha256sum data.tar > data.tar.sha256; sha256sum -c data.tar.sha256)
```

## 4. Cut over and accept

With the maintenance gate still active, start a single `gohigh` instance using the approved local image. Omit automatic dependencies, builds and pulls. Existing SQLite data stays attached to one writer.

```bash
test "${RECORDED_RELEASE_DECISION:-}" = GO
GOHIGH_IMAGE="$LOCAL_RELEASE_TAG" compose_release up -d --no-deps --no-build --pull never gohigh
container=$(GOHIGH_IMAGE="$LOCAL_RELEASE_TAG" compose_release ps -q gohigh)
test -n "$container"
test "$(docker inspect --format '{{.Image}}' "$container")" = "$approved_local_id"
```

Run smoke checks through operator ingress before opening public traffic. Use the direct private app URL and the public HTTPS route as applicable. Require `GET /healthz?strict=1` to return 200, `/api/version` to identify HyperLevel, and the app process to run as UID 1000. Inspect startup for migration failures. With an approved test account, verify sign-in, default English for a new user, persisted language preference, tenant and custom-role denial, public portal and restricted portal routes, and `off_env` plus HTTP 403 for both subscription sign-in and bridge pairing. For an upgrade, verify expected records, an upload and an operation that needs the preserved encryption key. Run approved integration checks with scoped credentials. [Staged verification details](2026-12-04-windows-local-takeover.md)

Reopen ingress after the checks pass. Observe strict health, 5xx rates, restarts, login errors, disk and backup freshness for the approved observation window. Record the image ID, source, timestamp, metrics and operator decision. Trigger rollback or withdraw ingress if identity mismatches, strict health stays red, migration or integrity checks fail, permissions or subscription controls regress, or error rates breach the agreed limits.

### 4.1 Final container hardening and digest pinning (prepared, not applied)

Apply this only in a separately approved change window after candidate-compatible staging checks pass. Do not use `latest`, automatic pulls or builds. Preserve the current image, Compose file, data volume and rollback bundle before changing the service.

For `gohigh`, the resolved Compose configuration must contain the approved image digest, `user: "1000:1000"`, `read_only: true`, `cap_drop: [ALL]`, only capabilities demonstrated as required by the candidate, `security_opt: [no-new-privileges:true]`, an explicit `/tmp` tmpfs and explicit writable data mounts. Verify ownership and write paths against a disposable copy before applying `read_only` to production.

For Caddy, pin the separately approved Caddy image by digest, keep ports 80/443 TCP and UDP 443, retain the named `/data` and `/config` volumes, add `cap_drop: [ALL]` and `security_opt: [no-new-privileges:true]`, and use a tmpfs for other writable temporary paths. Do not force a non-root Caddy UID until the pinned image and low-port binding have been verified in staging. Validate the Caddyfile, effective Compose JSON, certificate chain and external HTTPS before reopening ingress.

The acceptance record must include the actual container image IDs, resolved security options, UID/GID, writable mounts, strict health result, HTTPS result, backup freshness and rollback target. A hardening change is not a Node advisory decision and cannot close the Node gate.

## 5. Roll back or restore

1. Re-enable maintenance mode, stop writes, capture diagnostic timestamps and logs privately, and stop only `gohigh`. Preserve the failed candidate and the data it touched. A first launch ends with ingress withdrawn, the service stopped and its data retained for review.
2. On an upgrade, verify the approved previous image ID and configuration again. An image-only rollback against the current volume requires explicit schema and data compatibility. If compatibility is unknown or the database is damaged, stop there and restore into a **new empty volume** using the verified pre-change backup. Keep the failed volume untouched. Confirm the recovery point and account for post-backup writes before cutover. Reconcile them separately with the data owner if needed.
3. For a volume restore, verify `data.tar.sha256`, create a stopped recovery container bound to the approved fresh volume, and stream the archive with `docker cp -a - "$restore_container:/data/" < "$BACKUP_DIR/data.tar"`. Verify owner and mode of the SQLite file and key material. Run SQLite integrity and recovery checks against the restored copy. Configure the approved previous app image and Compose configuration to use that volume and confirm the effective mount before startup.
4. Start the previous approved image with `up -d --no-deps --no-build --pull never gohigh` and the approved rollback Compose settings. Confirm actual image ID, strict health, sign-in, data, language, tenant denials, disabled subscription controls and the approved ingress route. Reopen traffic after checks pass. Record the actual recovery point and elapsed recovery time, and route unresolved incidents through the [incident runbook](../incident-runbook.md).

For step 4, use the `compose_release` function with its variables set to the approved rollback configuration and the intended recovery volume. The `rollback_local_id` is the verified engine ID of the approved previous production image.

```bash
: "${ROLLBACK_IMAGE_TAG:?approved previous production image tag}"
: "${rollback_local_id:?verified previous production image ID}"
test "$(docker image inspect --format '{{.Id}}' "$ROLLBACK_IMAGE_TAG")" = "$rollback_local_id"
GOHIGH_IMAGE="$ROLLBACK_IMAGE_TAG" compose_release config --format json |
  jq -e --arg image "$ROLLBACK_IMAGE_TAG" '.services.gohigh.image == $image' >/dev/null
GOHIGH_IMAGE="$ROLLBACK_IMAGE_TAG" compose_release up -d --no-deps --no-build --pull never gohigh
container=$(GOHIGH_IMAGE="$ROLLBACK_IMAGE_TAG" compose_release ps -q gohigh)
test -n "$container"
test "$(docker inspect --format '{{.Image}}' "$container")" = "$rollback_local_id"
```

## 6. Host-side acceptance record

Do not mark the release GO until an authorised VPS operator records the following against the exact candidate digest. These are host-side attestations, not implied by the Windows rehearsal:

| Gate | Required record | Status for this review |
| --- | --- | --- |
| Host and change control | VPS identity, Linux/amd64 architecture, Docker/Compose project, private environment file, owner, change window and rollback authority | **OPEN — VPS access required** |
| Ingress and transport | DNS/certificate, TLS termination, private upstream, exposed ports, forwarding-header overwrite, Host/protocol behavior and sidecars | **OPEN — VPS access required** |
| Effective runtime | Resolved Compose configuration, exact image/config IDs, `PGHL_*` values, Node/OpenSSL flags, trust/CRL/client-certificate settings and native add-ons | **OPEN — VPS access required** |
| Data and dependencies | Data mount, migration decision, n8n/PostgreSQL dependency map and preservation confirmation | **OPEN — VPS access required; do not mutate resources** |
| Backup and recovery | Encrypted full backup, protected key custody, SHA-256, SQLite integrity on a new volume, restore point, elapsed recovery and prior-image rollback | **OPEN for production; local rehearsal PASS** |
| Onboarding and access | First-admin flow, login/logout, expiry, password reset, secure cookies, provider scope and disabled subscription/bridge controls | **OPEN for production; local functional acceptance PASS, r34 public booking localisation PASS** |
| Monitoring and incident response | Strict health, 5xx, restart, login-error, disk and backup-age alerts, delivery test, named owner and rollback instructions | **OPEN — VPS access required** |

Keep private credentials, environment values, backup keys and customer data out of the shared release evidence. Do not inspect or change n8n or PostgreSQL merely to close this checklist; record only the approved dependency and preservation state.

The VPS access-dependent rows above were verified during the authorised Step 12.27 preflight. The remaining monitoring blocker is external alert destination, credentials and delivery testing, not VPS access.

### 6.1 External backup and alert completion procedure

The VPS-local encrypted restic repository and isolated-volume restore are passing controls, but they are not an off-host recovery copy. The operator must choose one S3-compatible destination, create a bucket with versioning/retention appropriate to the recovery policy, create a scoped key limited to that bucket, and place the restic password in a separate root-only escrow. Then run a new snapshot, `restic check`, list the remote snapshot and restore into a new isolated volume. Do not delete the same-host repository until the remote restore passes.

The lowest-friction candidates identified for this small VPS are Cloudflare R2 (S3-compatible, no internet egress fee and 10 GB-month free on the Standard tier; [official pricing](https://developers.cloudflare.com/r2/pricing/)) and Backblaze B2 (S3-compatible, first 10 GB free and $6.95/TB-month starting storage; [official pricing](https://www.backblaze.com/cloud-storage/pricing)). Storj is a viable encrypted S3-compatible alternative but has a $5 monthly minimum; Wasabi's 1 TB minimum active-storage charge makes it a poor fit for this workload. These are provider prices, not an approval to open an account or incur spend. Restic client-side encryption remains required regardless of provider.

External alerting is similarly pending. Prefer a Healthchecks-style HTTPS ping or an approved webhook for the existing five-minute monitor; SMTP is a fallback. Store only the destination in a root-readable environment file with mode 0600, send a signed/secret URL over HTTPS, test both failure and recovery delivery, and record the timestamp and recipient without recording the URL or credentials. No alert credential is present in this repository or on the reviewed release evidence.

## 7. Node 22 HIGH release procedure

This procedure is prepared for the official release window and performs no action now. Preserve the current candidate, archives and local evidence while the advisory remains unpublished. The booking-localisation r34 candidate does not close this independent Node gate.

1. **Capture the authoritative release.** Open the official Node.js security notice and the Node 22 release page/index. Record publication time, CVE (or an explicit statement that no CVE is published), issue title, affected 22.x versions, prerequisites, affected component, fixed Node 22 version, release archive URLs and official SHA-256/PGP verification details. If any field remains unpublished, record `unpublished` and keep the security gate open.
2. **Assess applicability before changing anything.** Compare the disclosed affected range and prerequisites with the preserved runtime `v22.23.5`, embedded libraries, build flags, application call sites, native add-ons, proxy and integration sidecars. Use only the official Node advisory/release material or an authoritative Node.js clarification; do not infer safety from zero Trivy findings or from the OpenSSL/QUIC review.
3. **If the candidate is outside scope.** Record the exact authoritative rationale, the release URL and the evaluated runtime/configuration boundary in the advisory record. Keep the preserved candidate unchanged and continue the host-side preflight.
4. **If the candidate is affected or scope is uncertain.** Obtain the supported fixed Node 22 release, verify its official archive signature and checksum, and open a separately approved candidate change. Do not patch the existing archive in place. A future candidate must record its source revision, manifest/config digests, archive hash, package inputs and registry-digest state.
5. **Re-establish evidence for a changed candidate.** Run a current Trivy scan and both SBOM formats with no unaccepted critical/high findings; verify OCI blobs, layers, config and source labels; rerun the Node runtime/linkage/feature probe; run the necessary application, browser, isolation, privacy and MCP checks; and repeat staged health, backup/SQLite integrity, rollback and separate-volume restore on the new digest. Record all results and hashes before approval.
6. **Re-run approval.** Update the candidate index, applicability review, release register and PR description with the advisory decision. Only after the Node gate is closed and the VPS acceptance record is complete may an approver set `RECORDED_RELEASE_DECISION=GO`. No production command is authorised by this procedure itself.
