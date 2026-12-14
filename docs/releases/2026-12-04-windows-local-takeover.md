# NeoWorx HyperLevel Windows release register

## 14 December 2026 reconciliation

The pre-9-December Node 22 security uncertainty is superseded by the official 9 December Node.js release. The four HIGH advisories are `CVE-2026-143941`, `CVE-2026-143942`, `CVE-2026-143943` and `CVE-2026-143948`; Node `v22.24.0` is the fixed 22.x release. The final candidate `neoworx-hyperlevel:node2240-candidate-20261214` is recorded at digest `sha256:0597efac97590a9cba65016d6707f2818815ce6cb813d0bb870366ff35e80589` with rollback image `neoworx-hyperlevel:english-501e100-teamcal-r35` at `sha256:7afa5586ddbb932f6703e4d7710ec05c53b0758f2402ecd862502fbd113695de`.

The candidate is descended from r35 commit `501e100`; the r35 English/German localisation, public booking, team calendar, payments, routing, waitlist, booking, rescheduling, cancellation and security changes remain in the final source ancestry. Candidate build, scan, SBOM, hardened disposable runtime, isolated restore and fictional public booking journeys pass. Production remains **NO-GO** pending accepted exact-candidate release-surface/browser evidence and RackZar host/configuration attestation. See [final review evidence](evidence/2026-12-14-hyperlevel-final-review.json).

## NTOS end-to-end operational readiness (11 December 2026)

The post-acceptance review is recorded in [NTOS operational readiness](../ntos-recruitment-operational-readiness.md) and [operational readiness evidence](evidence/2026-12-11-local-ntos-operational-readiness.json). Stage 1 is live for the scheduled Monday 14 December 2026 advertising window. Synthetic cleanup remains owner-controlled because the current Baserow credential cannot delete. Founder review uses the existing Candidates and Applications tables and founder packet; acknowledgement, notifications, shortlisting, personalized communication, Stage 2, interview scheduling, assessment, selection and onboarding remain human-gated. No automated external communication was activated and no new infrastructure or subscription was introduced.

The mandatory AI-assisted scoring and follow-up review is recorded in [NTOS final completion plan](../ntos-final-completion-plan.md). Existing Stage 1 and Stage 2 graphs are preserved; full NTOS completion is **NO-GO pending owner-approved AI/email/calendar credentials, updateable communication history, Baserow review views and human-gated synthetic acceptance**. Stage 1 advertising remains **GO** and no external communication is active.

**Production NO-GO · 4 December 2026.** This register continues the [Alpine remediation record](2026-12-03-alpine-remediation.md). It covers verification on Docker Desktop for Linux/amd64.

The Windows host had 15.3 GiB RAM and approximately 209 GiB free on `C:` at intake. Docker Desktop ran Engine 29.9.3 with 16 logical CPUs, 7.4 GiB RAM and sufficient Linux storage. Git 2.55.0, Docker Buildx, Compose, Python 3.12 and Chrome 158 with matching-build ChromeDriver supported the local work.

## Provenance

| Role | Application revision | Original archive SHA-256 |
| --- | --- | --- |
| Candidate input | `e6a7bcadc6b2b33958400e712ddcd041246b02d1` | `ea3be3141fef52532201a442544ac42eee5c1afba240833615eb341072ce0815` |
| Rollback input | `fef7348ab829cfa9f54bb24c28ad9cc3cda2a17f` | `52d255d6d4c6ee4a6fbd3e7fad40259e48a189d6e8ae854ffae79b4bfa236761` |
| Corresponding candidate source | `e6a7bcadc6b2b33958400e712ddcd041246b02d1` | `e3de8abdd917b89824fe042c39933e73caddfc99a869a10e8d11e4917b47050a` |

The Windows checkout follows `neoworx/english-localisation` at workflow revision `697b7b33d8a9f4f375610033e1104defc04771c7`. The private `ac7222c` handoff repository returned no draft release or workflow run. The original archives were recovered directly from the Cloud workspace through its authenticated SSH portal. The host key fingerprint and all three archive hashes matched the prior handoff and release records. The archive bytes are retained locally with the release evidence.

Docker Desktop resolves the original candidate archive by manifest `sha256:a8c39c1c64e1e86cae7b5c03f4132d0d3faad0cf3b5359fc8c9a546fc73c40ac`. Its verified configuration digest is `sha256:d7a268b3f679dfd7d07b92a12b4f564b8fac599dd2bb5ac837c25d0a4b404402`. The prior register's `sha256:76f432b48cb1795fe624913b736337df3f79dac41e43780073466ff1cdcafdf2` refers to the separately exported Cloud OCI archive. [Original release manifest](neoworx-english-remediated-candidate.json)

The separate fallback build used the exact application Git tree and lockfile, digest-pinned Linux builder and runtime images, and the normal local HTTPS trust path in place of the Cloud CA secret mount. Its pre-patch manifest is `sha256:eb3d9910ca0e63915eb813a22f698fcf5bfd5a2b33a1032f5292e5f14231c222`. Release verification uses the recovered Cloud candidate and rollback inputs.

## Verification

The original image's Alpine trust keys verified the five pinned HTTPS downloads from `v3.24/main/x86_64` before the build and again during the offline install. BusyBox, `busybox-binsh` and `ssl_client` moved to `1.37.0-r32`, and `libcrypto3` and `libssl3` moved to `3.5.10-r0`. This five-package image passed the high/critical gate and the isolated staging and recovery checks. Its manifest `sha256:ae97670268d63d3800908518381e2323a82cfbbe0a8d268ada9ac53c5166927e` returned one medium finding for Alpine `zlib` 1.3.2-r1 (CVE-2026-4738).

The six-package candidate adds the signed `zlib` 1.4-r0 from the same stable branch. It installs all six updates in one offline layer on the recovered Cloud image. Its package inventory changed only at those six versions. The runtime configuration and the `/app`, entrypoint and Node binary fingerprint matched the original candidate. The build outputs and raw verification evidence are kept next to the checkout under `hyperlevel-local-release/`. [Upstream zlib 1.4 release](https://github.com/madler/zlib/releases/tag/v1.4)

| Patched image identity | Value |
| --- | --- |
| OCI manifest and Docker Desktop image ID | `sha256:cd210195c5bc8c8bd4f71b83f20d4e96ef8fd78ecb9160929fba0ef8cf192613` |
| Config digest | `sha256:428fa8fc3346f5134b6363ee4f5232e9060e6880ea4e7f8815adafe937532628` |
| Docker archive SHA-256 | `01010fd8fec6eb9a475391306681ac0d3a58ef428834bc0e5ea1be2515e54c17` |
| Application, Node binary and entrypoint fingerprint | `f813b9cebdcfffa0800ad6128c0db4abaed6e48aa31596beacd183109e4cd826` |

Trivy `0.77.0` scanned the verified OCI manifest for Alpine 3.24.4 using the official database updated on 4 December 2026 at 07:08 UTC. It counted 19 Alpine and 93 Node.js packages and reported **0 critical, 0 high, 0 medium, 0 low and 0 unknown** findings. The report includes unfixed findings in its scope and uses an empty configuration and ignore list. Syft `1.57.2` generated CycloneDX and SPDX SBOMs and confirmed all six new APK versions. The build also verified every OCI blob and all uncompressed layer digests. [Local evidence index](neoworx-english-windows-candidate.json)

The six-package image passed strict health, process UID 1000, authentication, access denials and ten English and German Chromium checks on a dedicated internal Docker network. The Windows browser reached it through a loopback relay with IP forwarding disabled. ChatGPT sign-in and bridge pairing were denied. The stopped archive retained Linux ownership and permissions, and SQLite `integrity_check` passed. Rollback to the original `fef7348` image preserved both fictional records and the German preference in **14.50 seconds**. Restoration onto a fresh volume recovered the earlier English preference and excluded the post-backup marker in **19.11 seconds**. [Staging outcome and artifact checksums](neoworx-english-windows-candidate.json)

The preserved application run for `e6a7bca` recorded **6,040 passed, 0 failed and 8 skipped** in 430 test files. Fresh `npm audit` checks of the full lockfile and runtime packages both reported zero findings. [Original full-suite evidence](evidence/2026-12-03-remediation/test-summary.json)

All **44 distinct focused source checks** passed across the local runs. Tenant isolation passed 10 cases on the first attempt and the one timed-out case on a targeted rerun with its original ten-minute limit. Cloud isolation passed 9 cases with Vitest's default per-test limit increased from 20 to 60 seconds for the local run. The access-denial case that hit the earlier 20-second limit completed in 22.39 seconds. Privacy coverage passed 11 and MCP passed 13. The final retries ran with private in-memory fixture storage and disabled external networking. The original timeouts and rerun logs are retained. [Focused results and log checksums](neoworx-english-windows-candidate.json)

## Isolated functional onboarding acceptance

The preserved candidate was exercised once in a new loopback-only disposable container using fictional data. The existing n8n and PostgreSQL containers, the earlier disposable candidate, candidate image, archives and release evidence were not modified. [Detailed acceptance evidence](evidence/2026-12-04-local/onboarding-functional-acceptance.json)

| Journey | Result | Evidence |
| --- | --- | --- |
| Initial administrator onboarding | **PASS** | Existing isolated setup, English preference and sub-account verified. |
| Session expiry and password reset | **PASS** | Expired session returned 401; fresh login returned 200; old member password returned 401 and reset password returned 200. |
| Contact, CRM pipeline and opportunity movement | **PASS** | Fictional contact edit and New-to-Qualified movement persisted. |
| Workflow creation and trigger execution | **PASS** | `contact.tag_added` completed and added the expected fixture tag. |
| Appointment scheduling and booking API | **PASS** | Fictional public booking returned a confirmed appointment. |
| Provider fixture paths | **PASS** | Local mail/SMS log delivery and fictional inbound email returned the expected results; no external credentials were used. |
| Authenticated English UI | **PASS** | Contacts, opportunities, workflows, calendars, conversations and agency integrations passed browser-language/marker checks. |
| Public booking English UI | **FAIL — historical** | The retained `e6a7bca` candidate returned `lang="de"` with German server-rendered labels. The separately versioned booking-localisation candidate below fixes this defect; the retained candidate is unchanged. |

The functional evidence is local acceptance only. Production remains NO-GO pending the Node advisory decision and the authorised VPS gates below.

## Step 12.26 — Booking-localisation candidate r34

The public booking defect was fixed in source revision `be7c868520ebc34ed0b74901c91745088d869ad3` and built as the separately versioned `neoworx-hyperlevel:english-be7c868-booking-r34` candidate. The prior verified candidate, Docker archives, n8n and PostgreSQL resources remain preserved. The OCI manifest is `sha256:6b0f980271e4257e69a7974527bdf53158d4dd707eae667db04cb07737af40cf`; the Docker-save and OCI archive hashes are recorded in the [candidate manifest](neoworx-english-windows-booking-candidate.json).

The r34 isolated fictional-data journey passed for default English, explicit German, English and German booking validation, fictional appointment preservation, German and English manage pages, and English cancellation. The targeted regression is [recorded here](evidence/2026-12-04-local/public-booking-localisation.json). Trivy `0.77.0` scanned the extracted OCI layout with the preserved database and reported **0 critical, 0 high, 0 medium, 0 low and 0 unknown** findings. The preserved Docker-save export was retained, but its scanner transport was rejected with invalid tar/index errors; this does not replace the passing OCI scan and remains recorded as a transport limitation.

The r33 generic-base intermediate was not approved: its scan exposed three HIGH and eleven MEDIUM findings. It is retained only as failed intermediate evidence. The approved local candidate is r34, built from the retained patched r32/zlib candidate rather than from r33.

## Node's embedded OpenSSL

The patched image reports Node `v22.23.5` with embedded OpenSSL `3.5.9`. The runtime build has `node_shared_openssl=false` and `openssl_quic=false`. Node exposes neither the `node:quic` built-in nor the `--experimental-quic` option. The runtime cipher list also has no AES-SIV entries. Dynamic linkage shows no `libssl` or `libcrypto` dependency for the Node executable.

The official Node.js notice for the security release expected on or shortly after 9 December 2026 identifies an unnamed HIGH issue in the 22.x, 24.x and 26.x release lines. As of this review it publishes no CVE, title, affected 22.x minor-version range, prerequisites or fixed Node 22 version. The candidate's `v22.23.5` is therefore potentially affected and cannot be cleared by the embedded OpenSSL review alone. [Official Node.js announcement](https://nodejs.org/en/blog/vulnerability/december-2026-security-releases) · [Current Node 22.23.5 release](https://nodejs.org/en/blog/release/v22.23.5/)

The preserved `hyperlevel-local-release` directory was located beside this checkout. All 23 SHA-256 records in the original candidate evidence index matched the corresponding local files, including the candidate and rollback archives, patched candidate archive, SBOMs, OCI scan evidence, runtime probe, npm audits and focused security logs. The new r34 Docker and OCI export hashes and scan report are recorded separately in the booking candidate manifest. The directory and archives remain outside version control.

## Step 12.27 — Team-calendar audit and RackZar preflight

The targeted audit of the separate team-calendar payment/routing renderer found customer-facing German-only output in the booking picker, date/time formatting, validation, confirmation, payment return, routing, waitlist, manage, reschedule and cancellation paths. The renderer did not accept the request locale and called `publicPage` without an explicit locale; the public API error paths in `server/modules/teamcal-public.ts` were also hardcoded German. The reviewed local patch and 51-test disposable regression now address these paths; the preserved candidate and production were not changed.

The authorised RackZar preflight initially stopped at SSH authentication because the established non-root identities were rejected. The corrected `root@vps01.neoworx.ai` identity authenticated successfully with the existing ed25519 key through the local SSH agent. The subsequent controlled remediation is recorded below; no candidate image, Node runtime, n8n or PostgreSQL resource was changed.

### SSH authentication follow-up

The local OpenSSH configuration still defaults to `walberts`, but RackZar authorises the same existing `id_ed25519` key for `root`. Its public fingerprint is `SHA256:V4kgJdrBCDO6oXTXmLR9b0TAvX1E206prs2f9G8ImdM`. The unlocked local agent supplied the key without exposing its passphrase. Key regeneration and weakened host verification remain prohibited.

### Step 12.27 root preflight results — 2026-12-05

The VPS is Ubuntu 24.04.5 on Linux 6.8 with 2 vCPU, 3.8 GiB RAM, 2 GiB swap and approximately 52 GiB free on `/`. Docker 29.10.1 and Compose v5.8.1 report the `gohigh` project with `gohigh-gohigh-1` healthy and `gohigh-caddy-1` running. The production HyperLevel image is `ghcr.io/baisesystems/hyperlevel:latest` at digest `sha256:b908950d00d30f2362654c6eaf157463a35cf59d40039c00738d8fe441bbef6a`; the app reports Node `v22.23.5`.

Caddy 2.11.9 runs in the Compose container and its mounted Caddyfile validates successfully. TCP 22, 80 and 443 plus UDP 443 are exposed; HyperLevel is bound to loopback TCP 4700. UFW is active with default-deny incoming policy and explicit 22/80/443 allows for IPv4 and IPv6. HTTP returns Caddy `308 Permanent Redirect` to HTTPS, but HTTPS currently fails with `0A000438` (`tlsv1 alert internal error`), so certificate and application HTTPS behavior are **FAIL/UNVERIFIED**. This requires authorised TLS/ingress remediation before production readiness.

The app and Caddy containers run as uid 0. The HyperLevel container drops all capabilities and sets `no-new-privileges`, but both containers retain writable root filesystems. Persistent Docker volumes are `gohigh_caddy-config`, `gohigh_caddy-data` and `gohigh_gohigh-data`. No PostgreSQL or n8n container or named volume is present on this VPS; the existing resources were not modified.

Only generic OS package backup artifacts and system timers were found during the initial preflight. Capacity for a future cloud n8n installation is available on the observed resources, with ports 5678, 5679, 8080 and 8443 unbound. The initial operational preflight was **CONDITIONAL / NO-GO**; the remediation status below supersedes the transient HTTPS and missing-local-evidence findings. Production remains conditional until off-host recovery, alert delivery, final container-hardening approval and the Node 22 security decision are complete.

OpenSSL describes CVE-2026-107494 and CVE-2026-124709 as QUIC-only. The verified Node build has QUIC disabled, so its exposed runtime has no QUIC path to those two defects. The other security fixes in OpenSSL 3.5.10 require separate assessment for Node. [OpenSSL 3.5 release notes](https://openssl-library.org/news/openssl-3.5-notes/)

The same executable also embeds zlib `1.3.1-e00f703`. Its upstream build inputs omit the contributed `infback9` code named in CVE-2026-4738. The Alpine package upgrade covers the separately installed shared `zlib` 1.4-r0. [Node v22.23.5 zlib build inputs](https://github.com/nodejs/node/blob/v22.23.5/deps/zlib/zlib.gyp)

### Step 12.27 controlled VPS remediation — 2026-12-05

Before the authorised changes, the existing Compose Caddyfile, Docker Compose file, container metadata, volume metadata and network metadata were preserved in the root-only rollback bundle `/root/hyperlevel-step-12-27-rollback-20261205T105143Z`. The preserved Caddyfile hash is `a905fdb7d09fe5ecb46f634ae77c322b8ff683301e24b41c87d9cf39077e0e2b`; the Compose file hash is `f8b7931e9429edfb562967eb9904ebc04301d5c8f96105c3828f410ab8614445`.

The app endpoint is now verified **PASS**: `app.neoworx.ai` resolves to `102.201.50.122`; HTTP returns Caddy `308 Permanent Redirect`; Caddy 2.11.9 validates its mounted configuration; the certificate subject is `app.neoworx.ai`, the issuer is Let's Encrypt `YE1`, the chain verifies with OpenSSL return code 0, and the certificate is valid through `2 March 2027 14:54:16 UTC`. External Windows HTTPS returned HTTP 200 with the expected Caddy and application security headers. No Caddyfile edit or service restart was needed; the earlier TLS alert had recovered through the existing ACME state.

Encrypted local backup and recovery controls are **PASS locally**. Restic `0.16.4` stores the HyperLevel SQLite backup in `/var/lib/hyperlevel-backup/repo` using the root-only password file `/var/lib/hyperlevel-backup/restic-password`. The daily timer retains 48 hourly, 14 daily and 6 monthly snapshots; SQLite `PRAGMA integrity_check`, a restic `read-data-subset=1/20` check and the latest snapshot all passed. The restore test recovered the database into disposable Docker volume `hyperlevel-restore-test-20261205T110219Z`; the database hash `865e68a6e6e26ce5e46eb81d4959b14affb13ab243e4b37be838dbafc213cf2d` matched and `integrity=ok` was recorded. The repository is same-host only until an S3-compatible off-host target, scoped credentials and secure password escrow are supplied.

The lightweight monitor is **PASS locally**. Its five-minute timer checks the strict public health endpoint, Docker container health, root disk below 80% and backup age below 26 hours. The backup, restore-test and monitor oneshot services exited with `Result=success` and `ExecMainStatus=0`; results are retained in the system journal. External alert delivery is not configured. A webhook, Healthchecks-style URL or SMTP credentials are an external dependency and must not be placed in this repository.

Container hardening remains **PARTIAL and unapplied**. The verified local candidate baseline is UID 1000, `cap-drop=ALL` with only documented additions, `no-new-privileges`, strict health and an isolated internal network. Production currently runs the app and Caddy as uid 0 with writable root filesystems; Caddy lacks the candidate capability and no-new-privileges settings; and the image is referenced by `latest`. Before final deployment, pin the approved image by digest, verify UID 1000 ownership and write paths in staging, apply least privilege and read-only root filesystems with explicit writable mounts/tmpfs, apply no-new-privileges to Caddy, and retain loopback app binding, health checks and restart policy. No production hardening change was applied in this remediation.

Remaining approval gates are exact: (1) provide and authorise the off-host encrypted backup destination and secure restic-password escrow, then test recovery from that destination; (2) provide and authorise alert-delivery credentials and perform a controlled alert test; (3) approve a deployment window for the candidate-compatible container hardening changes and digest-pinned image; (4) record the Node 22 HIGH advisory applicability/fix decision; and (5) separately authorise any future n8n installation. No English candidate was deployed, no Node upgrade was performed, no image was published, no PR was merged, and n8n/PostgreSQL resources were not modified.

Alpine remediation, image scanning and local runtime recovery passed. The completed review found no reachable path to the thirteen OpenSSL 3.5.10 fixes under the reviewed runtime profile. **Production remains NO-GO** pending applicability details for the separate announced HIGH Node 22.x issue and confirmation of the production configuration and recovery inputs. The expected Node release window is a review checkpoint. An authoritative earlier applicability decision can clear the same gate. [Applicability review](2026-12-04-node-openssl-applicability.md) · [Production deployment and rollback runbook](neoworx-production-runbook.md)

## Step 12.28 - Remaining operational gates and prospecting audit

### Step 12.29 - MEGA off-host Restic activation (7 December 2026)

This section supersedes the earlier pre-activation statements in this register. The existing MEGA account was authenticated privately through the encrypted rclone configuration. The proposed path was not present before activation; only the approved directory chain `WALBERTS VENTURES/INFRASTRUCTURE/BACKUPS/HyperLevel` was created, and the target was empty before repository initialization. No unrelated MEGA files were accessed, moved, pruned, deleted or overwritten. `rclone about mega:` reported 30 GiB total, 64.172 MiB used and 29.937 GiB free. A separate MEGA transfer quota was not exposed by the verified output and is not claimed as verified.

Restic `0.16.4` initialized repository `6ffc790c2c` at the dedicated rclone path. The first backup used the existing Docker data volume `/var/lib/docker/volumes/gohigh_gohigh-data/_data`, including a SQLite-consistent database copy, and saved snapshot `8b5c522d`; 9.178 MiB was added. `restic check --read-data-subset=1/20` returned no errors. The latest snapshot restored into a disposable root-owned directory, SQLite integrity returned `ok`, the restored database hash was `fccfe1e07681e46ba4929a61ff2d60d25a646f73be21f4a54e1ae7ee1b6df1a`, and the temporary restore directory was removed after verification.

The new root-only systemd workflow runs independently of the existing local backup system: daily off-host backup at 03:15 with 15-minute jitter, retention of 7 latest / 14 daily / 8 weekly / 6 monthly snapshots, weekly repository checks on Sunday at 04:15, and freshness monitoring every 15 minutes. The existing local backup, restore-test and monitor timers stayed enabled and active. Healthchecks.io delivery is now configured through four root-only URL files, with controlled fail/recovery acceptance completed. Private KeePassXC escrow retains the MEGA account recovery material, rclone config password, Restic repository password and Healthchecks ping URLs. [Sanitized activation evidence](evidence/2026-12-07-local/mega-restic-activation.json) [Healthchecks evidence](evidence/2026-12-07-local/healthchecks-monitoring.json)

The remaining approval gates are now: (1) approve the production hardening window and digest-pinned r35 image; (2) close the still-pending Node 22 HIGH advisory decision; (3) complete production-specific recovery and rollback acceptance for the exact approved image; and (4) separately authorise any future n8n installation. UptimeRobot HTTPS monitoring and other nonessential monitoring enhancements are explicitly deferred. No production deployment, Node upgrade, image publication, merge, n8n installation or PostgreSQL modification occurred.

The reviewed team-calendar patch defaults the separate payment/routing/waitlist/manage renderer to English, preserves explicit German through `?lang=de`, localizes public validation and error paths, and adds targeted regression coverage in `server/services/teamcal-pages.ts`, `server/modules/teamcal-public.ts` and `tests/teamcal.test.ts`. The disposable pinned Node 22.23.5 regression passed 51/51; the separate `teamcal-localisation-r35` candidate was built from commit `501e100`, scanned clean, staged with the hardened local profile and restored into a fresh volume. The preserved r34 image and archives remain unchanged.

The read-only prospecting audit is [recorded in JSON](evidence/2026-12-04-local/prospecting-feature-audit.json). Existing foundations are Meta and Google Ads lead ingestion, Places lookup, Google Business Profile/review operations, SEO URL/funnel audits, rule-based lead scoring, CRM primitives, workflows, campaigns and MCP/AI integrations. A complete Maps prospect database, combined website/SEO/reputation marketing audit, audit-to-CRM conversion and dedicated AI prospecting/outreach agent are not present as one cohesive feature; no prospecting feature was built.

The local encrypted Restic backup, isolated-volume restore, MEGA off-host recovery and Healthchecks.io failure/recovery acceptance are PASS. UptimeRobot HTTPS monitoring is deferred and is not required to preserve the current backup-alert control. No unrelated MEGA files were accessed or modified. The exact MEGA/rclone/Restic and Healthchecks.io procedures are in the [production runbook](neoworx-production-runbook.md), and the final digest-pinned app/Caddy hardening procedure is prepared there but has not been applied.

The disposable team-calendar regression is PASS (51/51) in the pinned Node 22.23.5 test container, and the separately versioned r35 candidate passes the current local build, Trivy/SBOM, hardened staging and isolated recovery gates; evidence is in [the dated regression record](evidence/2026-12-04-local/teamcal-localisation-regression.json) and [the r35 manifest](neoworx-english-windows-teamcal-r35-candidate.json). MEGA remote integrity/recovery and external Healthchecks failure/recovery acceptance are now PASS. Remaining exact approval gates are: (1) approve the production hardening window and digest-pinned r35 image; (2) close the still-pending Node 22 HIGH advisory decision; (3) complete production-specific recovery and rollback acceptance for the exact approved image; and (4) separately authorise any future n8n installation. UptimeRobot HTTPS monitoring is deferred. No production deployment, Node upgrade, image publication, merge, n8n installation or PostgreSQL modification occurred.

### Step 12.30 - Healthchecks.io monitoring activation (7 December 2026)

The operator privately created four Healthchecks.io checks, verified the email integration, stored all ping URLs in KeePassXC and provisioned them in root-only mode `0600` files on the VPS. The checks are `hyperlevel-local-backup`, `hyperlevel-mega-backup`, `hyperlevel-mega-integrity` and `hyperlevel-vps-heartbeat`; the URL values are intentionally absent from shared evidence.

The additive integration installed `/usr/local/sbin/hyperlevel-healthchecks-ping`, a daily local-backup freshness notifier, and a five-minute VPS heartbeat that checks the existing backup/integrity/monitor timers and root disk usage. Existing local and MEGA backup timers remained active. The existing MEGA success/failure hooks now read their provisioned URL files. A rollback bundle was created at `/root/hyperlevel-healthchecks-activation-rollback-20261207T204500Z` before the new files and units were enabled.

Controlled delivery testing sent one failure signal followed by recovery to each of the four private endpoints. All eight HTTP requests were accepted. The configured email integration was already verified privately; shared evidence records the transition test without copying mailbox contents or credentials. [Sanitized evidence](evidence/2026-12-07-local/healthchecks-monitoring.json)

UptimeRobot external HTTPS availability monitoring, additional monitoring channels and unrelated account registrations are deferred as nonessential. Commercial activation and cloud n8n work remain parallel planning tracks; n8n is not installed, and the HyperLevel production path remains gated independently by the Node 22 security decision, production hardening approval and production-specific recovery acceptance.

### Step 13.2 - Recovered original NTOS migration preparation (8 December 2026)

The original local NTOS implementation was recovered before any production migration. `NTOS-Local-Recruitment-v1.json` remains preserved and inactive at local workflow ID `wFD1llnKVOKDkN0I`; its 27-node, 24-connection graph includes the verified Baserow schema reads, replay protection, exact-email candidate reuse, immutable Applications row and founder-review packet. The local workflow and Baserow data were not modified.

Using the authenticated native n8n MCP connection, an inactive production staging copy was created as `NTOS - Original Recruitment v1 - PRODUCTION STAGING COPY` (`E2CgxIuiobOfzY4Z`). Its original 27-node graph was restored atomically, then one additional staging webhook ingress was added to feed the existing configuration and normalisation path. The copy is confirmed `active=false`, `not_published`, contains no attached credentials, and has not executed against Baserow. The six generic CRM templates remain inactive. HyperLevel, n8n, PostgreSQL, backup and archive resources remain preserved.

The verified field mapping remains database `523783`, Candidates table `1135267` (`Full Name`, `Email Address`) and Applications table `1340503` (`Application Key`, `Candidate Row ID`, `Submitted At`, `Answers JSON`, `Review Packet JSON`, `Assessment Status`). The direct Tally route is staged at `https://aios.neoworx.ai/webhook/ntos-recruitment-v1` for form `RGQv44`, but authentication is not configured and no synthetic submission was sent. Existing Make/ActivePieces delivery remains unchanged until direct delivery is verified.

The remaining NTOS gates are exact: (1) privately attach a cloud least-privilege Baserow credential with read/create access only to the verified database/tables; (2) privately configure Tally webhook signing/authentication; (3) send one synthetic signed submission using `NTOS-SYNTHETIC-PROD-001` and record stable question keys; (4) run first-write, replay, duplicate-candidate, partial-failure/retry and founder-review acceptance against clearly synthetic `.invalid` data; (5) complete KeePassXC recovery, rotation and revocation notes; and (6) obtain explicit approval before publish, activation, founder notification or any real applicant transfer. No secrets were recorded and no production workflow was activated. [Evidence](evidence/2026-12-08-local/ntos-original-migration.json)

### Step 13.3 - Tally HMAC execution-12 review (8 December 2026)

Execution `12` is **BLOCKED before normalization**. It contained a Tally signature header and an n8n-generated Base64 SHA-256 value, but the exact comparison failed. The reject branch returned HTTP 401; normalization, founder packet generation and all Baserow reads/writes were skipped. `liveWritesEnabled=false`, the workflow remains inactive and unpublished, and the 16 captured semantic question keys are preserved but not activation-verified.

The raw-body investigation passed: n8n supplied binary `data`; the 32,767 raw bytes matched the HTTP `Content-Length` and exactly matched UTF-8 `JSON.stringify(body)`. Read-only inspection of the installed n8n source confirms that Raw Body is Base64-encoded into `binary.data` and Crypto v2 decodes it before HMAC. The actual Tally payload contains one non-ASCII code unit, while the previous PowerShell fixture was ASCII-only and self-signed the exact bytes it sent. No user credential error is assumed.

Tally's official API supports read-only webhook listing, event listing and a POST retry endpoint scoped to one webhook delivery. Retry was not invoked because the direct webhook and delivery IDs were not obtained read-only. The next evidence step is to list the form's webhooks and events privately, select the direct n8n webhook, compare only sanitized metadata, and then—if approved—retry that single delivery. After authentication passes, run the already prepared normalization/founder-packet and isolated write-acceptance window. [Sanitized HMAC evidence](evidence/2026-12-08-local/ntos-tally-hmac-execution-12.json)

## Step 13 — Cloud n8n accessibility remediation

The independently deployed, digest-pinned n8n service is now externally reachable at `https://aios.neoworx.ai`. Public DNS returns A `102.201.50.122` and no AAAA record. The Caddy route is `aios.neoworx.ai -> n8n:5678`; the Let's Encrypt certificate is valid for `aios.neoworx.ai` through 7 March 2027 18:12:05 UTC. VPS and Windows IPv4 HTTPS checks returned `200`; `/`, `/setup` and `/healthz` returned `200`, and the returned HTML contained the n8n setup/login markers.

The initial failure was an n8n restart loop caused by the hardened read-only root filesystem blocking `/home/node/.cache` creation. The current compose file preserves the read-only root and adds only a bounded `128 MiB` `noexec,nosuid` tmpfs for that cache path. The pre-change compose copy is retained in `/root/step-13-n8n-rollback-20261207T211500Z`; no database or n8n data volume was reset. n8n `3.4.5` and PostgreSQL `16-alpine` are digest-pinned and healthy with zero n8n restarts at verification. HyperLevel, Caddy, existing Windows n8n/PostgreSQL resources, archives and backups remain preserved. [Accessibility evidence](evidence/2026-12-07-local/n8n-step-13-accessibility.json)

The owner account is now activated privately. The initial setup-page blocker is closed, but authenticated workflow/webhook/persistence/restart acceptance remains pending until the native MCP/API control path and fictional acceptance workflow are connected. No credentials or secrets are recorded.

### Step 13.1 - Secure n8n control bridge and recovery gate (7 December 2026)

The repository now contains a dependency-free Node 22 control bridge at `bridge/n8n-control.mjs` with focused tests in `tests/n8n-control.test.mjs`. It uses the official n8n REST API as a deterministic fallback and never accepts inline API keys: the key must be read from a user-only or root-only file named by `N8N_API_KEY_FILE`. Imports and updates are forced inactive, workflow deletion is not exposed, and test execution and activation require separate explicit flags. The audit blocks community nodes, high-risk code/command/file/SSH nodes, embedded credential material, insecure or private request targets, and unapproved dynamic/external hosts.

n8n `3.4.5` is above the documented native MCP create/edit capability threshold. The official native MCP endpoint is `https://aios.neoworx.ai/mcp-server/http`; a read-only probe returned `404` before instance-level MCP was enabled, while the official API endpoint returned `401` without an API key. No token was placed in source control, evidence or chat. The fastest supported Codex path is therefore owner-side instance-level MCP enablement followed by OAuth; the exact commands and least-privilege API fallback are in [the control-bridge instructions](../n8n-control-bridge.md).

The private ChatGPT Desktop-plugin path is not treated as a release dependency. OpenAI's current public documentation does not establish a Plus-compatible, full write-capable private custom MCP path; no third-party component was installed and no new account or subscription was created. Native Codex OAuth remains the primary integration. NTOS import remains inactive until a synthetic workflow passes audit, validation, fictional execution and recovery acceptance.

The existing HyperLevel local and MEGA Restic repositories, n8n/PostgreSQL volumes and all prior backup jobs remain preserved. Following explicit owner authorization, the dedicated n8n repository at `WALBERTS VENTURES/INFRASTRUCTURE/BACKUPS/n8n` was initialized as repository `477f3a6903`; local snapshot `7e6a4984` and MEGA snapshot `8fef9318` were created with the existing 7-latest/14-daily/8-weekly/6-monthly policy scoped to the `n8n` tag. Local and MEGA integrity checks passed, the consistent PostgreSQL dump restored 405 tables in an isolated container, and the restored pinned n8n image passed `/healthz` with the existing encryption key on an internal-only network. Disposable recovery resources were removed. The pending Node 22 HIGH advisory remains an independent HyperLevel production gate.

The refreshed Codex registry now exposes 23 official n8n MCP tools. Discovery, creation, editing, validation and manual test execution were verified. The six previously audited NTOS templates were imported inactive; all remain `active=false` and their HTTP credentials are intentionally unassigned. A separate synthetic recruitment workflow using a webhook-shaped Tally fixture, the core Baserow node and deterministic scoring validated successfully with pinned data: execution `1` returned score `80` and status `screening`, with no live Baserow write.

Exact remaining gates are: (1) privately supply the existing Baserow token, applicants table ID/field mapping, Tally webhook destination/signature configuration and HyperLevel API credential/base URL; (2) run one approved staging webhook against those existing integrations, with synthetic data only; (3) complete the private KeePassXC notes and verify credential rotation/revocation; (4) obtain human approval before publishing or activating any workflow; and (5) keep the unchanged HyperLevel Node 22 decision, hardening approval and production recovery gates. The owner OAuth grant includes publish, activation, delete, sharing and redaction-control scopes; none of those actions were used. No HyperLevel deployment, image publication, PR merge, n8n activation or real-data processing occurred.

### Step 13.4 - Tally webhook-specific secret correction (8 December 2026)

The current Tally webhook generated a new signing secret. The earlier synthetic PowerShell PASS used the previous credential and therefore did not prove authentication for the current Tally integration. The remediation is limited to private credential synchronization and one scoped delivery retry; no serialization or workflow rebuild is required unless that retry still fails authentication.

After updating the current secret privately in KeePassXC and n8n, run:

```powershell
& .\scripts\windows\Get-NTOSTallyWebhookDelivery.ps1 -OutputPath .\docs\releases\evidence\2026-12-08-local\ntos-tally-webhook-delivery.json
```

The probe uses the Tally API token only in memory, reads webhook metadata and delivery status, and excludes signing secrets, payloads, answers, attachment URLs, and API tokens from the evidence file. Use the selected webhook ID and failed delivery event ID from that sanitized file for a single Tally retry. Keep the NTOS workflow unpublished and inactive with `liveWritesEnabled=false`; acceptance requires authenticated routing, normalization, founder packet generation, and zero Baserow writes.

### Step 13.5 - NTOS signed preview acceptance (11 December 2026)

The failed delivery `830f052c-a0cd-4591-92ae-6797d2967ce3` was retried through the existing test listener after the current Tally webhook secret was synchronized privately. Execution `13` is a signed preview PASS: the Tally user agent and signature header were present, HMAC validation followed the true branch, normalization completed, all 16 stable question keys matched, and the founder evidence packet was generated.

The workflow remained inactive and unpublished with `liveWritesEnabled=false`. Baserow create/save nodes were not executed; the preview explicitly reported `PREVIEW ONLY - nothing saved or sent`. Existing mappings, duplicate protection, Make/ActivePieces integrations, application data, backups and infrastructure were preserved. [Acceptance evidence](evidence/2026-12-08-local/ntos-tally-webhook-acceptance-13.json)

The shortest remaining path is one separately authorized synthetic Baserow write-acceptance window for first write, exact replay and duplicate-candidate protection, followed by explicit approval to publish/activate recruitment intake. No real applicant data has been processed.

### Step 13.6 - Baserow write acceptance PASS (11 December 2026)

After the existing token was corrected to read/create on Candidates `1135267` and Applications `1340503` with update/delete still disabled, the isolated synthetic window passed all four checks: first applicant write (execution `15`), exact replay prevention (execution `16`), duplicate-candidate protection (execution `17`), and partial-failure reconciliation (executions `18` and `19`). All fixtures used `.invalid` addresses; founder review remained pending and no notifications were sent.

The temporary configuration was fully restored: original fixture and synthetic-write guard, `liveWritesEnabled=false`, `serialExecutionConfirmed=false`, inactive workflow and unpublished state. The production webhook was not executed and genuine applicant records were not modified. [Evidence](evidence/2026-12-11-local-ntos-baserow-write-acceptance.json)

The NTOS technical acceptance gate is PASS. Remaining gates are final human approval before publishing/activating recruitment intake and preparation/review of the separate inactive Stage 1 Express Interest form. The existing comprehensive form `RGQv44` remains preserved for Stage 2 qualification.

### Step 13.7 - Founder-approved Stage 1 Express Interest identified (11 December 2026)

The approved Stage 1 form is `NeoWorx AI — Express Interest`, form ID `rDloJL`, at `https://tally.so/r/rDloJL`. Its 14-field contract covers identity, contact, location, working arrangement, opportunity and expertise selections, URLs, collaboration preferences, availability, motivation and POPIA contact consent. The form is published for controlled integration testing only; recruitment advertising has not commenced.

The implementation handoff is recorded in [Stage 1 Express Interest preparation](../ntos-stage1-express-interest-preparation.md). The existing Stage 2 form `RGQv44` and workflow remain unchanged. Stage 1 metadata and actual webhook keys are not inferred from block IDs; a sanitized read-only Tally metadata export and one signed synthetic event remain required before the separate inactive route can be configured. Production concurrency is also pending because the current design documents strict serial operation but has no distributed lock or database uniqueness enforcement. No intake was activated and no applicant communication was sent.

### Step 13.8 - Stage 1 metadata reconciliation and isolated route (11 December 2026)

The sanitized Stage 1 export contains eight typed entries: required text, email, phone, text, link, link, optional link and required textarea. Labels, selectable values and webhook question keys were not returned. Eight order/type alignments are recorded as candidates only; working arrangement, opportunity preferences, areas of expertise, collaboration models, availability and consent remain unreturned and are not inferred. Evidence: [Stage 1 metadata reconciliation](evidence/2026-12-11-local-ntos-stage1-metadata-reconciliation.json).

An isolated six-node n8n mapping-capture workflow was created as `I6b8Gqrsw0Jpwe5e` with the existing Tally HMAC credential, Raw Body enabled, fail-closed 401 routing and zero Baserow/notification nodes. It is inactive and unpublished. One controlled synthetic `rDloJL` submission with an `.invalid` email remains the only required manual acceptance action to capture actual `fields[].key`, labels, types and option metadata. Stage 2 `RGQv44`, workflow `E2CgxIuiobOfzY4Z`, existing integrations and all production safety flags remain unchanged.

### Step 13.9 - Stage 1 signed mapping acceptance (11 December 2026)

The controlled synthetic Tally submission completed successfully in execution `20`. Signature authentication passed; 45 webhook fields were received, including 14 primary semantic fields and 31 Tally-generated checkbox child keys. All 14 primary keys, labels, types and selectable values are recorded without answers, secrets or Tally access URLs in [Stage 1 webhook mapping evidence](evidence/2026-12-11-local-ntos-stage1-tally-webhook-mapping-acceptance-20.json). The route performed zero Baserow writes and sent zero notifications.

The separate route remains inactive and unpublished. Its mapping node was updated with the verified 14-key preview normalizer, raw-answer preservation and founder-review-only flags. Safe runtime retesting after that update is pending because the original Tally payload contains bearer-style submission URLs; replay was rejected rather than re-disclosing or persisting those URLs. No production intake or Stage 2 workflow was changed.

### Step 13.10 - Stage 1 normalization attempt correctly blocked (11 December 2026)

The second synthetic delivery reached the updated route in execution `21`. Webhook receipt, HMAC authentication and 45-field capture passed. Strict normalization correctly rejected the synthetic email because it contained `@` but no dot after the domain separator. The founder packet and geographical alignment flags were not reached; Baserow writes and notifications remained zero. Evidence: [Stage 1 normalization acceptance](evidence/2026-12-11-local-ntos-stage1-normalization-acceptance-21.json).

No validation was weakened and no Baserow integration was started. One corrected synthetic address such as `stage1.synthetic@example.invalid` is the only remaining manual prerequisite before the inactive route can be extended with the previously validated Baserow/replay components.

### Step 13.11 - Stage 1 normalization and Baserow acceptance (11 December 2026)

The corrected sanitized fixture passed the existing normalization in execution `23`: all 14 verified primary keys were accepted, raw answers were preserved, the founder-review packet was generated with `humanReviewRequired=true`, and geographic alignment, working arrangement, entrepreneurial interest, availability, expertise, opportunity and consent flags were all set for human review. No notifications or writes occurred in that preview.

The inactive Stage 1 route was then extended with a separately guarded Baserow acceptance path. Execution `28` created synthetic Candidate row `38` and Application row `6` using the verified `field_<id>` payload keys and `Pending human review` status. Execution `29` replayed the identical application key and returned the existing Application row with zero new writes. Execution `31` used the same synthetic email with a new application key, reused Candidate row `38`, and created only Application row `7`. Earlier implementation diagnostics created superseded synthetic rows `36/37` and Applications `4/5`; all Stage 1 synthetic rows are recorded for owner cleanup because the existing token has delete disabled.

After acceptance, the synthetic write gate was restored to `acceptanceWriteTest=false`; `liveWritesEnabled=false`, `serialExecutionConfirmed=false`, `active=false` and `not_published` were verified. The production webhook was not executed, no genuine applicant data was processed, and Stage 2, Make/ActivePieces, n8n, PostgreSQL and backup resources were not modified.

The technical Stage 1 normalization, founder-packet, first-write, replay and duplicate-candidate gates are PASS. Production activation remains NO-GO until concurrency control and final approval are recorded. Evidence: [Stage 1 Baserow acceptance](evidence/2026-12-11-local-ntos-stage1-baserow-write-acceptance.json).

### Step 13.12 - NTOS production concurrency control (11 December 2026)

The simplest existing-infrastructure control was applied to the RackZar n8n instance: the root-only Compose override `/opt/n8n/.ntos-concurrency.override.yml` sets `N8N_CONCURRENCY_PRODUCTION_LIMIT=1`. A pre-change Compose copy was preserved at `/opt/n8n/docker-compose.yml.pre-ntos-concurrency-20261211T144056Z`; rollback is removal of the override followed by `docker compose -f docker-compose.yml up -d n8n` from `/opt/n8n`. Only `n8n-n8n-1` was recreated; PostgreSQL, HyperLevel, persistent n8n data, Caddy, integrations and backups were preserved.

Independent host verification passed: the effective container environment reports the limit as `1`, n8n and PostgreSQL are healthy, `https://aios.neoworx.ai/healthz` returned HTTP 200, and the existing service remained reachable. The preserved Stage 2 draft now records `serialExecutionConfirmed=true`; Stage 1 inherits the same instance-wide production limit. Both workflows remain inactive and unpublished, with `liveWritesEnabled=false` and/or the Stage 1 acceptance gate disabled. Evidence: [NTOS concurrency acceptance](evidence/2026-12-11-local-ntos-concurrency-acceptance.json).

Direct simultaneous production-webhook overlap testing is intentionally deferred until final publication approval because n8n's concurrency limit applies to production trigger executions and neither intake route may be published without that approval. This is a runtime-activation gate, not an unresolved configuration race. No database writes, notifications, genuine applicant processing or production activation occurred.

The Stage 1 workflow is still a mapping-capture staging route: its webhook response does not yet invoke the accepted Baserow persistence branch because `acceptanceWriteTest=false` remains in place. That route switch, Stage 2 live-write enablement if required, publication and the final owner approval are separate activation actions and were not performed here.

### Step 13.13 - Stage 1 production path prepared (11 December 2026)

The accepted Stage 1 persistence branch is now the prepared production path in workflow `I6b8Gqrsw0Jpwe5e`. The webhook node is named `Stage 1 Tally webhook (production-ready)` and retains POST path `ntos-express-interest-v1`, Raw Body, HMAC verification, fail-closed 401 handling, the verified 14-field normalizer, founder-review packet, replay protection and exact-email candidate reuse. The persistence branch now completes before the JSON 200 response `{"accepted":true,"mode":"production-intake","status":"received"}`.

An explicit live-write guard is present: `liveWritesEnabled=false`, `acceptanceWriteTest=false`, and the verified `serialExecutionConfirmed=true` host control. A production webhook received while live writes remain disabled fails closed before Baserow persistence. The workflow remains inactive and unpublished. Stage 2 `E2CgxIuiobOfzY4Z` remains inactive, unpublished and `liveWritesEnabled=false`. Evidence: [Stage 1 production preparation](evidence/2026-12-11-local-ntos-stage1-production-preparation.json).

The instance-wide `N8N_CONCURRENCY_PRODUCTION_LIMIT=1` is recorded as a temporary AIOS architectural constraint. It protects the current lookup-then-create paths; it must be revisited before parallel production intake workloads or broader AIOS scaling are introduced.

### Step 13.14 - Stage 1 activated under final approval (11 December 2026)

Final approval was received. The Stage 1 live-write guard was enabled and workflow `I6b8Gqrsw0Jpwe5e` was published as version `65a6d752-f6a6-447e-9395-ddf157544d15`. The production trigger activated successfully at `https://aios.neoworx.ai/webhook/ntos-express-interest-v1`; Stage 2 `E2CgxIuiobOfzY4Z` remains inactive and unpublished.

Two simultaneous real HTTPS requests without a Tally signature returned HTTP 401. Executions `34` and `35` reached the fail-closed rejection branch and did not reach Baserow nodes. The masked local harness `scripts/windows/Test-NTOSStage1ProductionConcurrency.ps1` then sent the authorized signed synthetic submission `NTOS-CONCURRENCY-LIVE-7c1296b84b88`; executions `37` and `38` returned HTTP 200, authenticated and normalized the request, but the intentional live synthetic guard stopped both before Baserow. No new Candidate or Application row was created.

The isolated authenticated acceptance scope then permitted only the exact designated submission through the production branch. Execution `44` created Candidate `39` and Application `8`; concurrent execution `46` found Application `8` for the same application key and performed no create. The exact-ID scope and disposable signer were removed immediately afterwards, the signer workflow was archived, and the restored published version `1ddccf13-a6c2-403c-8395-465630c12790` has no designated bypass. Public advertising is now **GO for Stage 1**. Existing synthetic cleanup remains separate: Candidate `39`, Application `8`, Candidate `38`, Applications `6/7`, superseded Candidates `36/37`, Applications `4/5`, and prior Stage 2 Candidates `34/35`, Applications `1/2/3`; the current token cannot delete them. Evidence: [Stage 1 production preparation](evidence/2026-12-11-local-ntos-stage1-production-preparation.json).

### Step 13.15 - Signed production concurrency acceptance PASS (11 December 2026)

The signed concurrency result confirms HMAC authentication, normalization, founder-review packet generation, one Candidate/Application persistence and one exact replay under `N8N_CONCURRENCY_PRODUCTION_LIMIT=1`. The temporary scope was exact-ID and authenticated, then removed; the general synthetic guard and live-write guard were verified intact. Stage 2 remains inactive and unpublished; n8n, PostgreSQL, HyperLevel, backups and existing integrations were preserved. Final NTOS advertising readiness is **GO for Stage 1**. HyperLevel’s separate Node security gate remains unchanged.
