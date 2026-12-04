# Step 12.24 runtime review

Production decision remains **NO-GO pending Node 22 advisory applicability and production preflight**. The Windows takeover register, candidate index, final runtime probe and scan evidence are now available in the checkout. The sibling `hyperlevel-local-release` directory was located and all 23 SHA-256 records in the candidate index matched the local archives and evidence files. The raw candidate, rollback and patched archives remain outside version control and were not rebuilt or republished.

The prior [manifest](neoworx-english-remediated-candidate.json) identifies the Cloud candidate and its historical results. The current candidate index identifies the patched Windows image as manifest `sha256:cd210195c5bc8c8bd4f71b83f20d4e96ef8fd78ecb9160929fba0ef8cf192613`, config `sha256:428fa8fc3346f5134b6363ee4f5232e9060e6880ea4e7f8815adafe937532628`, source `e6a7bcadc6b2b33958400e712ddcd041246b02d1` and Node `v22.23.5`. No build, transfer or image publication was repeated during this review.

## Embedded runtime

The final candidate probe reports Node 22.23.5 and embedded OpenSSL 3.5.9. Its recorded dynamic linkage excludes Alpine libssl/libcrypto, and the probe reports no QUIC built-in, experimental QUIC flag, SIV cipher, native add-on, runtime override or standalone OpenSSL CLI. These observations narrow the reviewed runtime paths but do not establish applicability of the separate unnamed Node 22 HIGH issue. [Final runtime probe](evidence/2026-12-04-local/node-openssl-runtime.json) · [Candidate index](neoworx-english-windows-candidate.json)

The official Node release index retrieved on 4 December still listed 22.23.5 as the latest Node 22 release, with OpenSSL 3.5.9. No newer Node 22 patch was established by that index. A version string alone cannot establish vendor backports. [Node release index](https://nodejs.org/dist/index.json)

## Pending Node 22 HIGH advisory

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

- [x] Read the Windows takeover, manifest, runtime inventory and complete scan. Verify OCI blobs, config digest, application source, package versions, source licences, scanner/database identity and absence of ignored findings. The 23 recorded SHA-256 values match the preserved local artefacts; record the exact customer candidate during approval.
- [ ] Resolve each runtime advisory above against build flags, native dependencies and deployed configuration. If a runtime change is needed, create a focused candidate, scan it and repeat its required regression gates.
- [ ] Resolve the official Node 22 HIGH announcement once its CVE or authoritative details are published. Record the CVE or explicitly record that none is published, exact affected versions, prerequisites, fixed Node 22 version and applicability to `v22.23.5`; until then this gate remains open.
- [ ] Verify an encrypted full-data backup with protected keys, SQLite integrity and restoration onto a separate volume. Record recovery time and responsible operator.
- [ ] Test initial administrator setup, login/logout, session expiry, password reset, secure cookie/proxy configuration and disabled ChatGPT sign-in and bridge endpoints on the exact candidate.
- [ ] Run tenant and cloud isolation, custom-role and agency permission checks. Cover cross-account read, write, delete and unauthenticated portal denials. Retain complete results.
- [ ] Verify English default, saved English/German preferences, Agency screens, MCP and Agent configuration, contact creation/editing, pipeline movement, fictional form capture, workflow triggers and booking. Use fictional provider fixtures.
- [ ] Rehearse the retained image rollback against staging data and separate-volume backup restoration. Confirm application/schema compatibility and subscription locks after both operations.
- [ ] Configure and test health, availability, disk/backup-age and error monitoring. Confirm alert delivery, operator ownership and recovery instructions without recording credentials in evidence.
- [ ] Review TLS/domain configuration, customer-data handling, provider credentials and the final release approval. Keep the approval tied to the verified digest and dated evidence. Stage verification alone does not authorise deployment.

The shortest approval path is to close the unpublished Node 22 HIGH advisory gate when official details arrive, confirm production host/proxy/runtime/recovery configuration, and complete the remaining candidate-specific checks above. The previously preserved full-suite and staging evidence applies to the recorded application revision and digest. Repeat the full suite if application code, dependencies or the image changes. No production access or approval is established by this local review.
