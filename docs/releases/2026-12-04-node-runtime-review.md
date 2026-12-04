# Step 12.24 runtime review

Production decision remains **NO-GO pending Windows evidence and runtime applicability review**. On 4 December the fetched localisation branch ended at `697b7b3`. Neither `2026-12-04-windows-local-takeover.md` nor `neoworx-english-windows-candidate.json` was present in that revision or the accessible workspace. The final Windows `node-runtime.json` and Trivy report were also unavailable. The successful Windows build is user-reported. Its OCI manifest, config digest, installed package versions and scan counts remain unverified here. Preserve that candidate and its archives.

The prior [manifest](neoworx-english-remediated-candidate.json) identifies the Cloud candidate and its historical results. Those identifiers and findings cannot establish the identity or security outcome of the Windows image. No build or transfer was repeated during this review.

## Embedded runtime

The earlier verified image reports Node 22.23.5 and embedded OpenSSL 3.5.9. Its recorded dynamic linkage excludes Alpine libssl/libcrypto. Patching the shared APK libraries therefore leaves the embedded implementation untouched. The earlier runtime exposes no `node:quic` built-in and reports no SIV ciphers. Reconfirm these observations on the Windows image. They provide limited evidence of API reachability and do not establish the contents or behaviour of every native extension. [Recorded linkage](evidence/2026-12-03-remediation/runtime-linkage.log)

The official Node release index retrieved on 4 December still listed 22.23.5 as the latest Node 22 release, with OpenSSL 3.5.9. No newer Node 22 patch was established by that index. A version string alone cannot establish vendor backports. [Node release index](https://nodejs.org/dist/index.json)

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

**Runtime upgrade decision remains conditional.** Before real customer acceptance, establish that every affected path is patched or unreachable in the exact delivered runtime and allowed configuration. An exposed affected path requires a focused patched runtime candidate before approval. Without that evidence, this review cannot approve retaining 3.5.9. Zero Trivy findings provide no substitute for the embedded-library review. A blanket claim that every 3.5.9 deployment requires replacement is also unsupported by the current evidence. No risk exception or runtime upgrade is applied here. [Upstream affected-version catalogue](https://openssl-library.org/news/vulnerabilities-3.5/)

## Customer onboarding approval checklist

- [ ] Read the Windows takeover, manifest, runtime inventory and complete scan. Verify OCI blobs, config digest, application source, package versions, source licences, scanner/database identity and absence of ignored findings. Record the exact customer candidate.
- [ ] Resolve each runtime advisory above against build flags, native dependencies and deployed configuration. If a runtime change is needed, create a focused candidate, scan it and repeat its required regression gates.
- [ ] Verify an encrypted full-data backup with protected keys, SQLite integrity and restoration onto a separate volume. Record recovery time and responsible operator.
- [ ] Test initial administrator setup, login/logout, session expiry, password reset, secure cookie/proxy configuration and disabled ChatGPT sign-in and bridge endpoints on the exact candidate.
- [ ] Run tenant and cloud isolation, custom-role and agency permission checks. Cover cross-account read, write, delete and unauthenticated portal denials. Retain complete results.
- [ ] Verify English default, saved English/German preferences, Agency screens, MCP and Agent configuration, contact creation/editing, pipeline movement, fictional form capture, workflow triggers and booking. Use fictional provider fixtures.
- [ ] Rehearse the retained image rollback against staging data and separate-volume backup restoration. Confirm application/schema compatibility and subscription locks after both operations.
- [ ] Configure and test health, availability, disk/backup-age and error monitoring. Confirm alert delivery, operator ownership and recovery instructions without recording credentials in evidence.
- [ ] Review TLS/domain configuration, customer-data handling, provider credentials and the final release approval. Keep the approval tied to the verified digest and dated evidence. Stage verification alone does not authorise deployment.

The shortest approval path is to make the existing Windows reports accessible, reconcile the exact candidate identity, close the runtime applicability matrix, and attach the missing candidate-specific checks above. The previously preserved full-suite evidence continues to describe its recorded application revision. Repeat the full suite if application code or dependencies change. The missing Windows reports prevent a final determination of which staging checks have already passed.
