# NeoWorx English candidate staging gate

Latest image identity and verified remediated rehearsal are recorded in the [remediated manifest](neoworx-english-remediated-candidate.json) and the [security review](2026-12-03-security-remediation.md). Historical measurements below refer to the original candidate.

Production remains **NO-GO**. The application candidate is `fef7348ab829cfa9f54bb24c28ad9cc3cda2a17f`, replacing `d91fcf6`. It was built and scanned locally on 3 December 2026. No registry publication, production deployment, production account connection or RackZar access occurred. See the [immutable manifest](neoworx-english-candidate.json), [verification report](2026-12-03-staging-verification.md) and [progress register](../english-localisation.md).

## Immutable build and promotion

1. Archive the exact application commit with `git archive` into an empty directory. Verify the source tree, archive and unchanged lockfile hashes in the manifest. Never build a release from an uncommitted working tree.
2. Use the [recorded resolved Dockerfile](evidence/2026-12-03/resolved.Dockerfile). It resolves the original two base images to the documented Node 22.23.5 index digests. In this managed Cloud environment only, npm steps additionally mount the session CA as a BuildKit `proxy_ca` secret. TLS verification remains enabled; the CA is neither copied to the source archive nor retained in image layers. Preserve the Docker client's configured session proxy. Do not substitute the executor's proxy hostname or disable certificate checking. The manifest records the actual recipe hash and resolved Dockerfile frontend digest.
3. Build for `linux/amd64`, label `org.opencontainers.image.revision` with the full commit, and use the exact source tag from the manifest. Retain build metadata, logs, source archive, recipe, licence texts and corresponding AGPL source. The successful native production build and licence check ran inside this build. An arm64 release needs its own image and verification.
4. The managed Docker driver cannot export OCI directly. The actual image was saved in Docker format, then losslessly represented as an OCI archive with deterministic gzip layers. Every uncompressed layer was checked against the image config's `rootfs.diff_ids`; every OCI blob digest was verified. The manifest records the **OCI manifest digest**, archive checksum and **separate Docker image config digest**. BuildKit's `containerimage.digest` in this Docker driver is the config digest; it is not a registry manifest digest.
5. No registry digest exists yet. A separately authorised publication must preserve or explicitly reconcile the OCI manifest digest and verify the resulting registry reference, platform and source label. Promote the same reviewed digest. Never substitute a floating tag. Retain a tested rollback image by digest before any production decision.

The actual image SBOMs (CycloneDX and SPDX), full Trivy findings and dependency audits are [version controlled](evidence/2026-12-03/). No vulnerability exception or dependency upgrade was applied. Serious findings remain open.

## Isolated local staging

The [Compose example](../../deploy/examples/neoworx-staging/compose.yaml) uses a separate named volume, loopback host binding, disabled subscription sign-in and no production credentials. Supply either the exact local `sha256:<image-config-id>` for a loaded, verified image, or a verified `repository@sha256:<manifest-digest>` after authorised publication. Validate with `docker compose -f deploy/examples/neoworx-staging/compose.yaml config --quiet`, then start only that project with `up -d --no-build --pull never`.

`PGHL_BEHIND_PROXY=0` defaults the application listener to loopback. Containers therefore also require **`PGHL_HOST=0.0.0.0`** so Docker can forward the port. The host publication stays `127.0.0.1:4701:4700`. A green in-container health check alone did not catch this configuration issue. The example is corrected and its configuration validation passes. Do not expose this local HTTP example remotely.

The actual rehearsal used its own Docker network and fictional accounts, a fresh data volume, then another volume for restoration. No external provider, mailbox, gateway, subscription or customer credential was configured. Session proxies were not inherited by the staging application. An internal-only Docker network prevented host port publication in this managed rootless daemon; it was replaced by a dedicated bridge network. This does **not** establish an outbound firewall boundary. Any later networked staging must independently enforce its intended egress restrictions.

### Verification checklist

- [x] Built source label, `linux/amd64` platform, licence files, source provenance and local immutable image/OCI digests recorded.
- [x] Actual image SBOM and vulnerability scans completed; serious findings retained. **Security assessment/remediation remains required.**
- [x] Healthy container and native admin/member API requests; application UID 1000; loopback-only host port; separate fictional database volume.
- [x] New profile defaults to English. Explicit English and German choices survive image process restarts.
- [x] `PGHL_SUBSCRIPTION_SIGNIN=off`, `PGHL_HOSTED=1`, no `PGHL_CHATGPT_SIGNIN_APPROVED`; `bridge_enabled=false`; ChatGPT start and bridge pairing return 403; subscription state is `off_env`.
- [x] Restricted member cannot read another account's contact, mutate contacts, access agency user administration or select the other account. The foreign contact remains intact. The fixture uses the native read-only role-template API.
- [x] Native database snapshot; consistent stopped-volume backup including key files; restore into a different volume; SQLite integrity check; original row remains and a post-backup marker is absent. Recovery to the health/API checks took about 10 seconds in this local fixture.
- [x] Completed bilingual Chromium and full unfiltered isolation/privacy/MCP/application runs. Isolation/privacy/MCP pass; the complete application run records 21 failures. See the verification report for baseline comparison and later focused repairs.
- [x] Actual `d91fcf6` image rollback and separate-volume backup restoration completed. Initial build/helper-container attempts hit `ENOSPC`; after preserving verified OCI archives and releasing disposable daemon copies, the prior build and sequential-container rehearsal passed. Rollback retained data and German preference (about 10.28 seconds); restore recovered earlier data and English preference (about 3.70 seconds after start). Failed attempts remain preserved. Strict health passed after storage cleanup. The staging service is stopped.
- [ ] Resolve all serious security findings and application failures; finish residual extension/generated display metadata before claiming comprehensive English coverage.
- [ ] Verify a published registry reference and source availability if publication is subsequently authorised. None was performed here.

## Backup and rollback procedure

Use an isolated Docker host with adequate disk capacity. The managed 7.9 GB `vfs` instance required one app container at a time, stopped-container `docker cp` for its checked full-volume backup, and archiving/removing unused daemon copies. Both verified OCI archives remain retained. The prior daemon image was removed after the successful rehearsal to recover space. Retain the reviewed candidate and earlier image by immutable digest; this prior image is a rollback reference, not a security-approved production build. Check their migration compatibility; localisation introduces no schema migration, but this must be rechecked for any later source revision.

1. Record the running image digest, environment and disabled subscription/bridge settings. Create a native database snapshot. Stop only the staging service, then copy its entire data volume to a separate backup volume or protected archive, including uploads, `secret` and `data.key`. Keep keys protected and separate for off-site backups as described in [Backups](../backups.md). Check SQLite integrity and file checksums. Never copy only a live database file while ignoring its WAL.
2. Start the candidate again and add a fictional post-backup marker. Stop it. Set `CANDIDATE_IMAGE` to the retained earlier image digest and start the **same staging service and data volume** with `up -d --no-build --pull never`. Never run two app versions against one writable volume. Verify health, sign-in, languages, permissions, portal routes, original/marker data and disabled sign-in/bridge settings. Record recovery time and image identity.
3. For backup restoration, keep the original volume untouched. Copy the stopped full-volume backup into another empty staging volume; run SQLite `integrity_check` before starting an app. Verify original rows/uploads/keys and the absence of the post-backup marker, then repeat the health/authentication/language/portal checks. Do not point the restore at production or run `down -v` as a rollback.
4. Preserve failed attempts and verification logs. A passing restart or backup restore is not an image rollback. The current rehearsal completed both distinct operations and preserved their image identities and data checks. Serious security findings and test failures still prevent production approval.

## Remediation rehearsal

The remediated Linux/amd64 OCI archive corresponds to application source `e6a7bca`. Use the manifest's resolved Dockerfile and source archive rather than a working-tree build. Extract with `tar --same-permissions -xzf source.tar.gz` so the application assets retain their recorded Git modes. An early archive build inherited a restrictive umask and failed to start as UID 1000. The corrected runtime ran as UID 1000 and its artifact digests differ from the rejected build.

Use the exact local Docker config ID from the manifest. On the 7.9 GB Cloud host, preserving both immutable Docker-save archives allowed unloading one image before loading the other. One application container at a time used the fixture volume. The prior image is the tested `fef7348` artifact with its config and OCI digests listed in the current manifest. Use the archive checksums and verify the image's config identity after `docker image load`.

Take the native database snapshot, stop the staging service before the volume copy and run SQLite `integrity_check` on the saved database. The actual rollback retained fictional records and the saved German preference. The separate restored volume recovered the earlier English preference and excluded the later record. Verify private file modes and ownership when copying the backup, especially under rootless Docker. Keep both subscription toggles off and verify both start/pairing routes return 403 after each image change.

The exact image passed strict health after restoration. The staging containers are stopped and removed. The [staging evidence](evidence/2026-12-03-remediation/staging-results.json) records results, and the [image scan](evidence/2026-12-03-remediation/candidate-trivy.json) retains the seven high Alpine findings that block production.
