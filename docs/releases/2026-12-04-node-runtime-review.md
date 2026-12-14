# Step 12.24 runtime review

## Consolidated 14 December decision

The pre-9-December Node 22 HIGH advisory uncertainty is superseded by the official 9 December security release. It identifies `CVE-2026-143941`, `CVE-2026-143942`, `CVE-2026-143943` and `CVE-2026-143948` as HIGH issues affecting the 22.x line; Node `v22.24.0` is the fixed Node 22 release. The candidate embeds Node `v22.24.0` and OpenSSL `3.5.10`. [Node.js advisory](https://nodejs.org/en/blog/vulnerability/december-2026-security-releases) · [Advisory evidence](evidence/2026-12-14-node-advisory.json)

The final candidate is descended from r35 commit `501e100` and has digest `sha256:0597efac97590a9cba65016d6707f2818815ce6cb813d0bb870366ff35e80589`. Build, scans, SBOMs, hardened disposable runtime, isolated restore, rollback reference and fictional public English/German booking journeys pass. Production remains **NO-GO** only for the remaining host attestation and accepted exact-candidate release-surface/browser gates. Historical text below is retained as superseded evidence, not as the current Node decision. [Final review](evidence/2026-12-14-hyperlevel-final-review.json)

## Current Node 22 security disposition (13 December 2026)

The official 9 December security release identifies four HIGH CVEs affecting all users of the 22.x line: `CVE-2026-143941` (HTTP/2 `respondWithFD()` use-after-free / remote crash), `CVE-2026-143942` (TLS client-certificate renegotiation authorization state), `CVE-2026-143943` (bracketed IPv6 literal hostname verification), and `CVE-2026-143948` (encrypted PEM public-key input can block the event loop). The fixed Node 22 release is `v22.24.0`, with llhttp, OpenSSL, undici and zstd dependency updates.

The preserved `v22.23.5` candidate is affected by the published 22.x version range. This review does not rebuild it. The remaining gate is a separately versioned `v22.24.0` candidate with fresh digest, scan, SBOM, runtime, functional, staging and recovery evidence. The prior unpublished-advisory note below is superseded by this disposition. [Official Node.js security release](https://nodejs.org/en/blog/vulnerability/december-2026-security-releases) Â· [Node release index](https://nodejs.org/dist/index.json)

Production decision remains **NO-GO pending Node 22 advisory applicability and production preflight**. The Windows takeover register, original candidate index, booking-localisation candidate manifest, runtime probe and scan evidence are available in the checkout. The sibling `hyperlevel-local-release` directory was located and all 23 SHA-256 records in the original candidate index matched the local archives and evidence files. The raw candidate, rollback and patched archives remain outside version control; r34 was built once as a separately versioned local candidate and was not published.

The prior [manifest](neoworx-english-remediated-candidate.json) identifies the Cloud candidate and its historical results. The retained verified candidate remains manifest `sha256:cd210195c5bc8c8bd4f71b83f20d4e96ef8fd78ecb9160929fba0ef8cf192613`. The new booking-localisation candidate is recorded in [its manifest](neoworx-english-windows-booking-candidate.json) with source `be7c868520ebc34ed0b74901c91745088d869ad3`, OCI manifest `sha256:6b0f980271e4257e69a7974527bdf53158d4dd707eae667db04cb07737af40cf` and Node `v22.23.5`.

## Embedded runtime

The final candidate probe reports Node 22.23.5 and embedded OpenSSL 3.5.9. Its recorded dynamic linkage excludes Alpine libssl/libcrypto, and the probe reports no QUIC built-in, experimental QUIC flag, SIV cipher, native add-on, runtime override or standalone OpenSSL CLI. These observations narrow the reviewed runtime paths but do not establish applicability of the separate unnamed Node 22 HIGH issue. [Final runtime probe](evidence/2026-12-04-local/node-openssl-runtime.json) · [Candidate index](neoworx-english-windows-candidate.json)

The official Node release index retrieved on 4 December still listed 22.23.5 as the latest Node 22 release, with OpenSSL 3.5.9. No newer Node 22 patch was established by that index. A version string alone cannot establish vendor backports. [Node release index](https://nodejs.org/dist/index.json)

## Node 22 HIGH advisory - resolved upstream, unapplied locally

The official Node.js announcement, last updated 2 December, identifies a HIGH issue in the 22.x, 24.x and 26.x release lines and expects releases on or shortly after 9 December 2026. It publishes no CVE, title, affected 22.x minor range, prerequisites, technical description or fixed Node 22 version. Applicability to the preserved `v22.23.5` runtime is therefore **undetermined**; do not infer exclusion from the embedded OpenSSL review. [Official announcement](https://nodejs.org/en/blog/vulnerability/december-2026-security-releases) · [Current Node 22.23.5 release](https://nodejs.org/en/blog/release/v22.23.5/)

## Upstream advisory inventory

The following fixes distinguish 3.5.10 from 3.5.9. Each requires an applicability disposition for the final binary and deployment. Upstream classifies these fixes Low. Preserve scanner severities independently. Older fixes included in 3.5.9 require confirmation of the vendor binary and any backports. [OpenSSL release notes](https://openssl-library.org/news/openssl-3.5-notes/)

| CVE | Affected feature | Final-image review needed |
| --- | --- | --- |
| CVE-2026-35190 | TLS key share with Suite B | TLS build flags and configuration |
| CVE-2026-84785 | QUIC reassembly | QUIC availability and consumers |
| CVE-2026-88822 | QUIC peer detection | QUIC availability and consumers |
| CVE-2026-95691 | QUIC CRYPTO processing | QUIC availability and consumers |
| CVE-2026-107494 | QUIC queueing | QUIC availability and consumers |
| CVE-2026-124709 | QUIC rejected streams | QUIC availability and consumers |
| CVE-2026-88823 | AES-GCM-SIV | Cipher availability and callers |
| CVE-2026-95692 | AES-GCM-SIV | Cipher availability and callers |
| CVE-2026-120666 | AES-SIV | Cipher availability and call order |
| CVE-2026-107493 | PEM stack append | Native PEM consumers and ownership |
| CVE-2026-107496 | CMS encryption | Native CMS consumers |
| CVE-2026-121482 | CRL verification | CRL flags and CMS consumers |
| CVE-2026-84786 | DANE client | Native DANE consumers |

For CRL verification, assess enabled CRL checking and message provenance. For DANE, inspect consumers that combine traditional PKI and DANE validation. The lack of an application QUIC endpoint narrows the five QUIC paths but does not dispose of the other eight advisories. [Upstream November advisory](https://openssl-library.org/news/secadv/20261124.txt)

**Runtime upgrade decision remains conditional.** The reviewed OpenSSL 3.5.10 paths were assessed as unreachable in the preserved profile, but the separate unnamed Node 22 HIGH issue remains open because its code path is unpublished. If the official Node release identifies an affected path, use the fixed supported Node 22 runtime and repeat scan, SBOM, runtime, application, staging and recovery evidence on the new digest. Zero Trivy findings do not substitute for that decision. [Applicability review](2026-12-04-node-openssl-applicability.md) · [Upstream affected-version catalogue](https://openssl-library.org/news/vulnerabilities-3.5/)

## Customer onboarding approval checklist

The following local gates are closed from the preserved evidence; no test suite was rerun for this reconciliation:

- [x] Candidate provenance, 23 recorded SHA-256 values, OCI/config/source identity, package inventory, SBOMs, scanner/database identity and zero ignored findings verified against `hyperlevel-local-release`.
- [x] Published OpenSSL 3.5.10 runtime paths reviewed for the preserved profile. Thirteen CVEs were assessed and none has an identified reachable path; this does not decide the separate unpublished Node issue or production overrides.
- [x] Candidate strict health, UID 1000 startup, authentication, role/tenant/portal denials, disabled ChatGPT sign-in and bridge pairing verified in fictional-data staging.
- [x] The retained focused source evidence records 44 passed tenant, cloud, privacy and MCP checks, including cross-account denials and the documented timeout retries.
- [x] English default, saved English/German preference persistence and the recorded Agency, MCP, Agent and portal Chromium checks passed on the preserved candidate.
- [x] Staged native backup/SQLite integrity, rollback and separate-volume restore passed; rollback and restore times are recorded in the candidate index.
- [x] The targeted fictional-data onboarding acceptance passed administrator setup, session expiry, password reset, contacts, CRM movement, workflow trigger execution, appointment booking, local provider fixtures and authenticated English UI. [Acceptance evidence](evidence/2026-12-04-local/onboarding-functional-acceptance.json)

These local or candidate-specific gates remain open because the retained evidence does not cover them completely:

- [x] Public booking English UI is fixed in the separately versioned r34 candidate. Default `/book/:slug`, validation, confirmation, manage and cancellation output now use English unless German is explicitly selected or requested through German `Accept-Language`; `lang=de` remains supported. [Booking evidence](evidence/2026-12-04-local/public-booking-localisation.json)
- [ ] The official Node 22 HIGH announcement must be resolved as described below. Until then, the candidate remains potentially affected.
- [ ] The production instance must be attested through the host-side checklist in the runbook. Local rehearsal evidence does not attest production TLS, proxy, credentials, data, monitoring or recovery.

### Exact authorised-VPS gates

These checks require authorised access to the target VPS or its private operator records; they were not performed here:

1. Host identity, architecture, Docker/Compose project, private environment file, approved change window and exact candidate/rollback image and config IDs.
2. Public DNS/certificate/TLS termination, private app upstream, forwarding-header overwrite, Host/protocol preservation, exposed ports and any proxy or integration sidecars.
3. Effective production Node/OpenSSL flags, trust/CRL/client-certificate settings, native add-ons, environment overrides, `PGHL_*` values and persisted subscription/bridge controls.
4. Existing production data mount, n8n/PostgreSQL dependency/resource mapping and the operator-approved migration or no-migration decision. Do not mutate those resources during verification.
5. Encrypted full backup, protected key custody, archive hash, SQLite integrity on a new volume, restore point, recovery time and rollback authority.
6. Least privilege, admin/operator access, secure cookies, session/password-reset behavior and the approved provider-credential scope.
7. Health, 5xx, restart, login-error, disk and backup-age monitoring, alert delivery, named operator ownership and incident/rollback instructions.

No production access or approval is established by this local review. The exact procedure for the Node decision and any required fixed-runtime candidate is in the production runbook.
