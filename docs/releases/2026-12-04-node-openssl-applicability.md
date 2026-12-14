# Embedded Node OpenSSL applicability review

## Consolidated 14 December decision

The pre-9-December unnamed Node advisory is superseded. The official 9 December release publishes four HIGH CVEs affecting Node 22.x and fixes them in `v22.24.0`. The final candidate uses Node `v22.24.0` and OpenSSL `3.5.10`; the Node security gate is therefore closed for this candidate. Production remains **NO-GO** for the separate host/configuration and exact-candidate release-surface/browser acceptance gates. [Node advisory evidence](evidence/2026-12-14-node-advisory.json) · [Final candidate evidence](evidence/2026-12-14-hyperlevel-final-review.json)

**Production recommendation as of 4 December 2026: NO-GO.** The thirteen published OpenSSL 3.5.10 fixes have no identified reachable path in the reviewed HyperLevel runtime. They do not independently require an emergency Node rebuild or a wait for 9 December. The forthcoming Node 22.x release has a separate announced HIGH-severity issue whose scope is unpublished. In addition, the live ingress, runtime overrides and production recovery arrangements have yet to be attested. Hold public promotion until both items are resolved. [OpenSSL 3.5 advisories](https://www.openssl-library.org/news/vulnerabilities-3.5/) · [Node.js release notice](https://nodejs.org/en/blog/vulnerability/december-2026-security-releases)

## Reviewed boundary

- Application `e6a7bcadc6b2b33958400e712ddcd041246b02d1`, Linux/amd64 manifest `sha256:cd210195c5bc8c8bd4f71b83f20d4e96ef8fd78ecb9160929fba0ef8cf192613`. An offline, read-only container probe verified Node `v22.23.5`, embedded OpenSSL `3.5.9`, no dynamic `libssl`/`libcrypto` linkage, no OpenSSL command-line executable, and zero native Node add-ons under `/app`. Alpine supplies shared `libcrypto3` and `libssl3` at `3.5.10-r0`. The package scan and this embedded-code review cover separate evidence. [Runtime probe](evidence/2026-12-04-local/node-openssl-runtime.json) · [Release evidence index](neoworx-english-windows-candidate.json)
- The app serves plain HTTP using `node:http`. The repository Caddy example terminates public TLS and proxies HTTP to port 4700. Browser HTTPS belongs to the ingress. Outbound HTTPS, TLS-enabled mail and backup endpoints still use Node’s TLS client. The source review found ordinary HTTPS, SMTP and IMAP configuration in these paths. It found no application switch or option for DANE, certificate revocation lists (CRLs), CMS encryption, Suite B certificate flags, or SIV ciphers. The bundled application and backup encryption use AES-GCM, including AES-256-GCM for stored secrets and backup data. Web Push uses AES-128-GCM. [App listener](../../server/core/app.ts) · [Proxy example](../../deploy/caddy/Caddyfile) · [HTTPS helper](../../server/services/net.ts) · [Mail sync](../../server/modules/mail-sync.ts) · [Secret encryption](../../server/core/secrets.ts) · [Backup encryption](../../server/services/backup-crypto.ts) · [Web Push](../../server/services/webpush.ts)
- The disposition applies to the pinned image and the deployment profile defined in the [production runbook](neoworx-production-runbook.md). Custom TLS or OpenSSL settings, native add-ons, and separate proxy or integration processes need their own review. The production host was outside the scope of this inspection.

## Announced Node 22 HIGH issue

The official Node.js announcement was last updated on 2 December 2026. It announces a security release for the 26.x, 24.x and 22.x lines on or shortly after 9 December 2026 and says only that the highest-severity issue is HIGH. It does not publish a CVE, issue title, affected minor-version range, technical prerequisite or patched version. The official Node 22.23.5 release page lists the vulnerabilities fixed in the 11 November release; those are not evidence of the identity of the pending December issue.

| Field | Verified status on 4 December 2026 |
| --- | --- |
| Advisory identity / CVE | Not published. The announcement is an unnamed HIGH issue, not a disclosed CVE record. |
| Severity | HIGH, according to the official announcement. |
| Affected versions | The 22.x, 24.x and 26.x release lines are named. The exact affected 22.x minor-version range is unpublished; the candidate's `v22.23.5` therefore remains potentially affected. |
| Publication status | Announcement only; no CVE, description, prerequisites, CVSS details or affected-component statement was available from the official Node.js notice at review time. |
| Available fix | No fixed Node 22 version was published at review time. Node.js says the security releases will be available on or shortly after 9 December 2026. |
| Applicability to this runtime | Undetermined. The reviewed profile cannot be cleared by the embedded OpenSSL/QUIC analysis because the pending Node issue's code path is unknown. |

This uncertainty is deliberate. Do not infer that the issue is OpenSSL-related, HTTP-related, reachable, or excluded from the HyperLevel profile until the official Node.js release or an authoritative Node.js applicability statement identifies it.

## Advisory dispositions

The OpenSSL library rates the thirteen 3.5.10 fixes Low. The table records the prerequisite and why it is absent in the reviewed profile. In particular, ordinary outbound TLS and PEM trust loading are in scope for review. [OpenSSL release notes](https://openssl-library.org/news/openssl-3.5-notes/) · [OpenSSL 3.5 advisory details](https://www.openssl-library.org/news/vulnerabilities-3.5/)

| CVEs | Prerequisite | HyperLevel disposition |
| --- | --- | --- |
| CVE-2026-84785, CVE-2026-88822, CVE-2026-95691, CVE-2026-107494, CVE-2026-124709 | OpenSSL QUIC stream or connection handling | Unreachable. The binary has `openssl_quic=false`. The `node:quic` built-in and experimental flag are absent. Any QUIC offered by the ingress belongs to the separately managed proxy. |
| CVE-2026-35190 | Node would have to serve TLS 1.3 with the OpenSSL Suite B certificate flag | Unreachable in the app. HyperLevel’s listener is HTTP, its outbound connections are TLS clients, and the reviewed image has no Suite B configuration. |
| CVE-2026-84786 | Application enables OpenSSL DANE with the affected TLSA trust modes | Unreachable in the reviewed clients. The app uses ordinary certificate and hostname verification on its HTTPS paths and supplies no DANE or TLSA configuration. |
| CVE-2026-88823, CVE-2026-95692 | Use of AES-GCM-SIV | Unreachable. The binary’s `crypto.getCiphers()` reported no SIV ciphers. The application uses standard AES-GCM. |
| CVE-2026-120666 | Direct use of AES-SIV with the affected authenticated-data ordering | Unreachable. AES-SIV is absent from the exposed cipher inventory and the app crypto call sites. |
| CVE-2026-107493 | Reuse of a caller-supplied `X509_INFO` stack after PEM loading fails | Unreachable on reviewed paths. Node’s built-in context loads ordinary X.509 certificates, and the vendored OpenSSL file loader calls `PEM_X509_INFO_read_bio_ex` with a null initial stack. There is no bundled native add-on to supply its own stack. |
| CVE-2026-107496 | Direct CMS encryption to an untrusted elliptic-curve recipient certificate | Unreachable. HyperLevel exposes no CMS encryption path. Its outbound TLS and application AES-GCM paths do not invoke CMS encryption. |
| CVE-2026-121482 | Certificate-chain verification with CRL checking enabled, with the main attack surface in CMS/PKCS#7 verification | Unreachable in the reviewed profile. CRL checks are opt-in. Node v22.23.5 sets `X509_V_FLAG_CRL_CHECK` and `X509_V_FLAG_CRL_CHECK_ALL` when a CRL is added. The app supplies no `crl` option and implements no CMS/PKCS#7 signature-verification path. Keep this assumption for outbound connections as well as ingress. |

The earlier CRL-distribution-point heap-growth issue, CVE-2026-35189, was fixed in 3.5.9. The December ECH issues CVE-2026-120665 and CVE-2026-123780 and the ASN.1 issue CVE-2026-120667 concern the advisory’s 4.x ranges. [OpenSSL 3.5 advisories](https://www.openssl-library.org/news/vulnerabilities-3.5/) · [OpenSSL 4.1 advisories](https://www.openssl-library.org/news/vulnerabilities-4.1/)

The native integration review used the pinned [Node secure-context wrapper](https://github.com/nodejs/node/blob/v22.23.5/lib/internal/tls/secure-context.js), [Node C++ TLS context](https://github.com/nodejs/node/blob/v22.23.5/src/crypto/crypto_context.cc), and [vendored OpenSSL certificate file loader](https://github.com/nodejs/node/blob/v22.23.5/deps/openssl/openssl/crypto/x509/by_file.c).

## What clears the hold

| Priority | Release requirement |
| --- | --- |
| Mandatory security decision | Obtain the official advisory identity/CVE, affected version range, prerequisites and fixed Node 22 version for the announced HIGH issue. Until those are published, this gate is open. If it applies to this profile, use the patched supported Node 22 runtime, record the new image identity, and repeat the package scan, runtime scope checks, full application tests, staged recovery, and approval on the new digest. If the exact runtime is outside the affected scope or the relevant code path is excluded, record the authoritative rationale and proceed through the same deployment preflight on the preserved candidate. |
| Mandatory operational preflight | Confirm the approved host and proxy configuration, image and recovery references, restore readiness, access and monitoring through the [production runbook](neoworx-production-runbook.md). The controls need host-side confirmation before exposure. |
| Optional improvements | Adopt a later supported Node 22 maintenance build with the newer embedded OpenSSL on the normal release cadence if the disclosed issues remain excluded. Automating collection of embedded-library evidence and adding a recurring proxy and restore attestation would improve repeatability. |

The official distribution index still lists `22.23.5` as the latest 22.x release at review time. The 9 December window is the expected opportunity to obtain undisclosed Node advisory details. An authoritative earlier clarification can clear the same decision. The announcement gives no CVE detail, runtime prerequisites, or assurance that the release bundles OpenSSL 3.5.10. [Node.js release index](https://nodejs.org/dist/index.json) · [Node.js release notice](https://nodejs.org/en/blog/vulnerability/december-2026-security-releases)
