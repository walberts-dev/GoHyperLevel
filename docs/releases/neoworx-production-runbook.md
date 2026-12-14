# NeoWorx HyperLevel production deployment and rollback

## 0. Review status — 14 December 2026

The pre-9-December unnamed Node 22 advisory is superseded. The official 9 December Node.js security release publishes four HIGH CVEs affecting the 22.x line and fixes them in Node `v22.24.0`; see [the advisory decision](evidence/2026-12-14-node-advisory.json). The final candidate under review is `neoworx-hyperlevel:node2240-candidate-20261214` with digest `sha256:0597efac97590a9cba65016d6707f2818815ce6cb813d0bb870366ff35e80589`. The preserved `neoworx-hyperlevel:english-501e100-teamcal-r35` image with digest `sha256:7afa5586ddbb932f6703e4d7710ec05c53b0758f2402ecd862502fbd113695de` is the rollback reference.

The candidate build, scans, SBOMs, runtime health/restart, hardened disposable staging, isolated backup/restore, rollback identity, and fictional English/German public booking journeys pass. The release remains **NO-GO** until accepted exact-candidate release-surface regression/browser evidence and read-only RackZar host/configuration attestation are closed. No deployment, merge, push, n8n/PostgreSQL change, or production mutation occurred in this review. [Final review evidence](evidence/2026-12-14-hyperlevel-final-review.json)

**Current decision is NO-GO.** This is an operator runbook for a separately approved change window. Record the GO decision against an exact image and target before using the cutover commands. The Windows rehearsal used fictional data and Docker Desktop. Its recovery times are evidence for the rehearsal environment. [Release register](2026-12-04-windows-local-takeover.md) · [Node applicability and decision gates](2026-12-04-node-openssl-applicability.md)

## 1. Approve the release and recovery inputs

The advisory wording in the legacy checklist below predates 9 December. For this review, use section 0 and `docs/releases/evidence/2026-12-14-node-advisory.json` as the authoritative Node decision; do not treat the historical “unnamed” wording below as an open gate.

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
| Backup and recovery | Encrypted full backup, protected key custody, SHA-256, SQLite integrity on a new volume, restore point, elapsed recovery and prior-image rollback | **MEGA off-host PASS; production-image rollback acceptance OPEN** |
| Onboarding and access | First-admin flow, login/logout, expiry, password reset, secure cookies, provider scope and disabled subscription/bridge controls | **OPEN for production; local functional acceptance PASS, r34 public booking localisation PASS** |
| Monitoring and incident response | Strict health, 5xx, restart, login-error, disk and backup-age alerts, delivery test, named owner and rollback instructions | **Healthchecks delivery PASS; external HTTPS monitoring deferred** |

Keep private credentials, environment values, backup keys and customer data out of the shared release evidence. Do not inspect or change n8n or PostgreSQL merely to close this checklist; record only the approved dependency and preservation state.

The VPS access-dependent rows above were verified during the authorised Step 12.27 preflight. The remaining monitoring blocker is external alert destination, credentials and delivery testing, not VPS access. The MEGA activation and VPS-local freshness controls are recorded in `evidence/2026-12-07-local/mega-restic-activation.json`.

### 6.1 External backup and alert completion procedure

The VPS-local encrypted restic repository and isolated-volume restore are passing controls, but they are not an off-host recovery copy. The approved off-host target for this review is the existing MEGA Cloud account through the rclone MEGA backend. This does not create an account or alter existing MEGA files. Use a new, dedicated repository path only after the owner authorises the first write.

Compatibility is structurally supported: restic's `rclone:` backend starts `rclone serve restic --stdio` and passes the configured `remote:path` to rclone; rclone's MEGA backend supports authenticated file operations and its own client-side encryption. Restic still encrypts and authenticates the repository independently. This is a two-layer encryption design, not a substitute for a separately escrowed restic repository password. The rclone backend and MEGA backend have operational limitations, including account/session authentication, duplicate-file behavior and possible memory pressure during large listings; the first remote snapshot, `restic check` and isolated restore are mandatory acceptance gates.

### 6.2 MEGA through rclone: exact controlled procedure

The procedure below is retained as the controlled reference. The approved activation was completed on 7 December 2026 at `WALBERTS VENTURES/INFRASTRUCTURE/BACKUPS/HyperLevel`; the verified paths, quota, snapshot and recovery evidence are recorded in section 6.3 and the dated evidence file.

1. In the MEGA web client, sign in once with the existing account so its encryption keys are initialized. Confirm the account storage quota and available space in the account storage view. Preserve the MEGA recovery key and 2FA recovery material in the separate password escrow. Do not place either in this repository or in shared release evidence.
2. On the authorised VPS, install a reviewed rclone release only if `rclone version` is not already available. Run `rclone config` as the backup service identity, create a new remote with type `mega`, enter the existing MEGA email and password interactively, and provide the current 2FA code only when prompted. Never put a password or 2FA code in shell history, a unit file or a command argument.
3. Encrypt the rclone configuration with `rclone config encryption set` or the `rclone config` configuration-password flow. Store the encrypted config at a root-only path such as `/etc/hyperlevel/rclone-mega.conf` with mode 0600. Store the rclone configuration password separately, for example in `/etc/hyperlevel/rclone-mega.env` with mode 0600 and `RCLONE_CONFIG_PASS=...`; do not print the file or run `rclone config show` in shared logs.
4. Point a disposable read-only check at the remote: `RCLONE_CONFIG=/etc/hyperlevel/rclone-mega.conf rclone lsd mega:`. Confirm `rclone about mega:` or the MEGA storage view reports enough free space for the planned repository plus the retention headroom. If the MEGA backend does not provide `about`, use `rclone size mega:HyperLevel` after the dedicated path has been authorised.
5. Create a new dedicated folder only after approval, for example `mega:HyperLevel/restic`, and initialise a **new** restic repository there. Do not copy, move, prune or delete any existing MEGA files and do not replace the existing local repository. Use a new restic password distinct from the MEGA password:

```bash
export RCLONE_CONFIG=/etc/hyperlevel/rclone-mega.conf
export RESTIC_REPOSITORY='rclone:mega:HyperLevel/restic'
export RESTIC_PASSWORD_FILE=/etc/hyperlevel/restic-mega-password
restic init
restic backup /var/lib/hyperlevel-backup/input
restic snapshots
```

6. Match the local policy only after the first snapshot and integrity check pass: retain 48 hourly, 14 daily and 6 monthly snapshots, then run `restic forget --keep-hourly 48 --keep-daily 14 --keep-monthly 6 --prune`. Record the remote snapshot ID and repository statistics without recording credentials.
7. Verify integrity with `restic check --read-data-subset=1/20`, then restore the latest snapshot to a **new isolated volume** or disposable directory. Run SQLite `PRAGMA integrity_check`, compare the restored database hash with the snapshot source, confirm expected fictional/approved records and verify uploads/key material. Do not bind the restore volume to the production service. Repeat the restore test after the first scheduled remote backup.
8. Automate only after acceptance: a root-owned systemd service should load the two root-only environment files, run the backup, `restic check` on its schedule and retention separately, and write status to the journal. Keep the existing same-host Restic timer unchanged until remote recovery has passed.

The MEGA backend requires the MEGA account email and password, and optionally a current 2FA code; rclone also requires the MEGA account's encryption keys to have been initialized by a normal browser login. The rclone configuration password and the restic repository password are separate secrets. The MEGA quota, remote repository size, snapshot count, last successful backup, last `restic check` and last isolated restore must be recorded in the private operator record.

External alerting is similarly pending. Use Healthchecks.io for the existing five-minute monitor and backup job. Create separate checks for the monitor and the backup timer, use matching VPS timezone and grace periods, enable email integration for the named operator, and enable hourly/daily email reminders for checks that remain down. Healthchecks.io describes this as a dead-man's-switch check-in model and its free offering supports 20 checks ([official monitoring guide](https://healthchecks.io/docs/monitoring_cron_jobs/), [official notifications guide](https://healthchecks.io/docs/configuring_notifications/)). Store only the generated ping URL in a root-readable environment file with mode 0600, send start/success/failure pings over HTTPS, test both failure and recovery delivery, and record the timestamp and recipient without recording the URL or credentials. No alert credential is present in this repository or on the reviewed release evidence.

Exact Healthchecks.io setup: create a private project; add `hyperlevel-monitor` with a five-minute period and a grace period longer than the existing check interval; add `hyperlevel-backup` with the actual backup schedule and a conservative grace period; configure the operator email integration and Email Reports; copy each secret ping URL once into the root-only monitor environment file; have the systemd monitor send `/start`, then the base URL on success or `/fail` on failure; and deliberately induce one disposable test failure, verify the email, then restore the service and verify the recovery email/state. The ping URL is a credential and must never be committed, printed or pasted into the release register.

### 6.3 Verified MEGA activation — 7 December 2026

The existing MEGA account was authenticated privately through the encrypted rclone configuration. The proposed path was absent before activation; only the approved directory chain `WALBERTS VENTURES/INFRASTRUCTURE/BACKUPS/HyperLevel` was created, and the target was empty before repository initialization. No unrelated MEGA files were accessed, moved, pruned, deleted or overwritten. `rclone about mega:` reported 30 GiB total, 64.172 MiB used and 29.937 GiB free. A separate MEGA transfer quota was not exposed by the verified rclone output and is not claimed as verified.

Restic `0.16.4` initialized repository `6ffc790c2c` at the dedicated rclone path. The first backup used the existing Docker data volume `/var/lib/docker/volumes/gohigh_gohigh-data/_data`, including a SQLite-consistent database copy, and saved snapshot `8b5c522d`; 9.178 MiB was added. `restic check --read-data-subset=1/20` returned no errors. The latest snapshot restored into a disposable root-owned directory, SQLite integrity returned `ok`, and the restored database hash was `fccfe1e07681e46ba4929a61ff2d60d25a646f73be21f4a54e1ae7ee1b6df1a`. The temporary restore directory was removed after verification.

The separate root-only systemd workflow runs independently of the existing local backup system: daily off-host backup at 03:15 with 15-minute jitter, retention of 7 latest / 14 daily / 8 weekly / 6 monthly snapshots, weekly repository checks on Sunday at 04:15, and freshness monitoring every 15 minutes. The existing local backup, restore-test and monitor timers remained enabled and active. Healthchecks.io delivery is recorded in section 6.4. KeePassXC retains the MEGA recovery material, rclone config password, Restic repository password and Healthchecks ping URLs. [Sanitized activation evidence](evidence/2026-12-07-local/mega-restic-activation.json)

### 6.4 Healthchecks.io monitoring and failure notification

The operator created and privately verified a free Healthchecks.io account and email integration. Four checks are configured: `hyperlevel-local-backup` (daily, three-hour grace), `hyperlevel-mega-backup` (daily, three-hour grace), `hyperlevel-mega-integrity` (weekly, two-day grace) and `hyperlevel-vps-heartbeat` (15-minute period, ten-minute grace). Their ping URLs are credentials and are stored only in KeePassXC and these root-only VPS files: `/etc/hyperlevel/healthchecks-local-backup-url`, `/etc/hyperlevel/healthchecks-mega-url`, `/etc/hyperlevel/healthchecks-mega-check-url` and `/etc/hyperlevel/healthchecks-vps-heartbeat-url`.

The VPS integration is additive. Existing MEGA backup and integrity scripts use their existing optional hooks. New root-owned helper and systemd units provide a daily local-backup freshness ping and a five-minute VPS heartbeat that checks the existing backup, restore-test, monitor, MEGA-backup, MEGA-integrity and MEGA-monitor timers plus root disk usage. No existing service was replaced or restarted. The pre-change rollback bundle is `/root/hyperlevel-healthchecks-activation-rollback-20261207T204500Z`.

Failure and recovery acceptance was completed on 7 December 2026: each of the four endpoints received a controlled `/fail` request and then a recovery ping; all eight HTTPS requests returned success. The Healthchecks email integration had already been privately verified by the operator. Do not place ping URLs, provider passwords or mailbox contents in this repository. The sanitized evidence is [here](evidence/2026-12-07-local/healthchecks-monitoring.json).

UptimeRobot or another external HTTPS monitor is deliberately deferred. It is not required to close the current backup and operational-alert gate, and no additional monitoring account is to be registered without a later scope decision. If reactivated, monitor `https://app.neoworx.ai/healthz?strict=1` externally at a free five-minute interval and route alerts to the existing operator email; do not alter Caddy or the application for this purpose.

## 7. Node 22 HIGH release procedure

This procedure is prepared for the official release window and performs no action now. Preserve the current candidate, archives and local evidence while the advisory remains unpublished. The booking-localisation r34 candidate does not close this independent Node gate.

1. **Capture the authoritative release.** Open the official Node.js security notice and the Node 22 release page/index. Record publication time, CVE (or an explicit statement that no CVE is published), issue title, affected 22.x versions, prerequisites, affected component, fixed Node 22 version, release archive URLs and official SHA-256/PGP verification details. If any field remains unpublished, record `unpublished` and keep the security gate open.
2. **Assess applicability before changing anything.** Compare the disclosed affected range and prerequisites with the preserved runtime `v22.23.5`, embedded libraries, build flags, application call sites, native add-ons, proxy and integration sidecars. Use only the official Node advisory/release material or an authoritative Node.js clarification; do not infer safety from zero Trivy findings or from the OpenSSL/QUIC review.
3. **If the candidate is outside scope.** Record the exact authoritative rationale, the release URL and the evaluated runtime/configuration boundary in the advisory record. Keep the preserved candidate unchanged and continue the host-side preflight.
4. **If the candidate is affected or scope is uncertain.** Obtain the supported fixed Node 22 release, verify its official archive signature and checksum, and open a separately approved candidate change. Do not patch the existing archive in place. A future candidate must record its source revision, manifest/config digests, archive hash, package inputs and registry-digest state.
5. **Re-establish evidence for a changed candidate.** Run a current Trivy scan and both SBOM formats with no unaccepted critical/high findings; verify OCI blobs, layers, config and source labels; rerun the Node runtime/linkage/feature probe; run the necessary application, browser, isolation, privacy and MCP checks; and repeat staged health, backup/SQLite integrity, rollback and separate-volume restore on the new digest. Record all results and hashes before approval.
6. **Re-run approval.** Update the candidate index, applicability review, release register and PR description with the advisory decision. Only after the Node gate is closed and the VPS acceptance record is complete may an approver set `RECORDED_RELEASE_DECISION=GO`. No production command is authorised by this procedure itself.

## 8. Cloud n8n deployment accessibility checkpoint

The independent cloud n8n service is deployed at `https://aios.neoworx.ai` using digest-pinned official images, private PostgreSQL persistence, no host-published application port and the existing Caddy HTTPS ingress. The verified image identities and accessibility results are recorded in [the Step 13 evidence](evidence/2026-12-07-local/n8n-step-13-accessibility.json).

The n8n container retains a read-only root filesystem, dropped capabilities, `no-new-privileges`, bounded CPU/memory and a private internal database network. n8n `3.4.5` also requires a bounded writable cache at `/home/node/.cache`; this is supplied as a `128 MiB` `noexec,nosuid` tmpfs. Preserve the rollback copy before any future compose change. Do not reset either named volume.

Before commercial workflow activation, the operator must privately complete the initial owner registration at the setup page. That gate is complete. Native MCP OAuth is connected, 23 official tools are callable, six audited NTOS workflows are imported inactive, and the synthetic recruitment workflow passed manual execution using pinned fictional data. A live staging webhook/persistence check remains gated on the existing Baserow token/table mapping, Tally webhook configuration and HyperLevel API credential. Store the n8n encryption key and database password only in the root-only environment file and the separately approved password escrow; never record them in shared evidence. The HyperLevel Node 22 security gate remains independent and unchanged.

### 8.1 Secure Codex control bridge

Use the installed n8n native MCP before considering any third-party connector. n8n `3.4.5` supports the documented native workflow search, workflow-level exposure, testing and create/edit capabilities. Instance-level MCP is enabled and OAuth is complete. The refreshed Codex registry exposes 23 tools, including workflow search, creation, update, validation, manual execution and execution inspection. The exact verified tool names and granted scopes are recorded in `evidence/2026-12-07-local/n8n-control-bridge.json`.

```powershell
codex mcp add n8n --url "https://aios.neoworx.ai/mcp-server/http"
codex mcp login n8n
```

Approve the browser consent privately. Do not paste OAuth tokens, refresh tokens or API keys into chat, source control or workflow JSON. Keep all customer-facing workflows unexposed and inactive until backup/recovery acceptance passes. The native MCP path is preferred because it keeps authentication in the supported Codex client flow.

The repository fallback is `node bridge/n8n-control.mjs`. It supports `templates`, `audit`, `list`, `get`, `import`, `update`, `test` and `activate`; imports and updates force `active: false`, `test` requires `--confirm-test`, and `activate` requires `--confirm-activation`. Set `N8N_BASE_URL` if the endpoint changes and set `N8N_API_KEY_FILE` to a file readable only by the operator or root. Grant only workflow list/read/create/update and execution read/list scopes for the fictional acceptance phase. Add credential, community-package, delete or activation scopes only after a separately approved operation. Record the key's owner, expiry, scopes, storage path and revocation steps in KeePassXC, but never the key in this repository.

Every imported template must pass the bridge audit and a human review of nodes, credentials, request destinations, expressions, webhooks, community packages and permissions. Reject code/command/file/SSH nodes, embedded secrets, private or non-HTTPS targets and unapproved dynamic destinations. Keep new workflows inactive. Require human confirmation for destructive actions, production activation and sensitive transfers; use synthetic fixtures for test execution.

### 8.2 n8n backup and isolated recovery acceptance

This gate is separate from the existing HyperLevel backup acceptance. After explicit approval for the n8n data payload, extend the existing encrypted Restic workflow without changing its repository password, rclone encryption password, MEGA path or current HyperLevel jobs:

1. Dump PostgreSQL from the running `n8n-postgres-1` container with `pg_dump --format=custom --no-owner --no-privileges` into a root-only temporary directory. Do not print the dump or any environment values.
2. Snapshot the existing `aios_n8n_data` and `aios_n8n_postgres_data` volumes plus the dump and a non-secret manifest into the existing local Restic repository, tagged `n8n`.
3. Copy only the `n8n`-tagged snapshot to `rclone:mega:WALBERTS VENTURES/INFRASTRUCTURE/BACKUPS/HyperLevel`; apply n8n-specific retention without pruning other tags or unrelated MEGA paths.
4. Run `restic check --read-data-subset=5%` against both local and MEGA repositories, record only timestamps, snapshot IDs, hashes and result status, and send failure state through the existing monitoring path.
5. Restore the latest MEGA snapshot into a disposable directory/volumes and start an isolated PostgreSQL plus n8n pair with no public ports. Verify the dump restores, the n8n data volume is readable, the existing encryption key decrypts stored credentials, the fictional workflow runs, and restart recovery succeeds. Remove only the disposable restore resources after evidence is captured.

The owner explicitly approved the n8n/PostgreSQL application-data transfer on 8 December 2026. Acceptance passed: dedicated repository `477f3a6903` at the requested path received local snapshot `7e6a4984` and MEGA snapshot `8fef9318`; local and MEGA `restic check --read-data-subset=5%` passed; the custom PostgreSQL dump restored 405 tables in a disposable PostgreSQL container; the restored n8n data volume started the pinned image and passed `/healthz` on an internal-only network; and all disposable containers, volumes, networks and restore directories were removed. The HyperLevel repository, HyperLevel tags and existing backup jobs were not pruned or modified. No production data is processed before human workflow activation approval. KeePassXC must contain recovery notes for the n8n encryption key, database credential, Restic password, rclone config password and MEGA recovery material; values remain outside source control and chat transcripts.

### 8.4 NTOS acceptance result

The six audited templates are present in n8n and inactive. The synthetic recruitment workflow `oGEizJRVRBDPmeO6` uses a webhook-shaped Tally intake, immediately persists raw applicant data through the core Baserow node, then calculates a deterministic screening score. Validation passed for three nodes; pinned manual execution `1` passed with `candidate_score=80`, `candidate_status=screening` and `synthetic_test=true`. The Baserow node was pinned, so no live record was created. The installed instance has no Tally node; the existing Tally form must continue to deliver to the webhook boundary or a separately approved community-package decision is required. The missing private configuration is limited to the Baserow token/table mapping, Tally webhook/signature settings and HyperLevel API credential/base URL. All workflows remain inactive until human approval.

The new manual staging webhook check used execution `2` and the synthetic applicant `staging-applicant@example.test`. It reached `Store raw applicant` and failed before persistence with `Node does not have any credentials set`; no Baserow write occurred. The workflow currently has no duplicate lookup/idempotency guard, no Error Trigger or failure branch, and no founder notification path. These are mandatory pre-activation gates, not optional enhancements.

### 8.5 Final NTOS production activation checklist

- [ ] Assign the existing least-privilege Baserow token credential and replace the applicants table placeholder.
- [ ] Confirm Tally form ID, POST field mapping, webhook URL, signature verification and invalid-signature rejection.
- [ ] Add and test duplicate prevention using normalized email plus an approved idempotency/unique-key policy.
- [ ] Add and test retry/error routing with a shared Error Trigger or approved error workflow.
- [ ] Configure and privately test founder failure and recovery notifications.
- [ ] Run one synthetic staging submission and verify exactly one Baserow record, score, audit fields and notification.
- [ ] Record rotation/revocation evidence in the six KeePassXC entries.
- [ ] Obtain explicit human approval, publish only the reviewed version, then activate the intake workflow.

Until every box is complete, technical-partner recruitment must not submit real applicant data to this workflow; all six NTOS workflows remain inactive.

### 8.3 ChatGPT Plus boundary

Do not install a third-party ChatGPT Desktop plugin as part of this release. OpenAI's public documentation describes local MCP apps in Desktop-only plugins, but does not establish Plus support for a private full write-capable custom MCP connection. Treat that path as an optional future investigation, not as a control-plane dependency; use native Codex OAuth first.
