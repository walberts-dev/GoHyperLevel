# Draft PR #1 — HyperLevel Node 22.24.0 release review

## Summary

- Reconciles the December r35 English-localisation candidate with the separately versioned Node `v22.24.0` candidate from `ff43232`.
- Records the official 9 December Node.js HIGH advisories and fixed Node 22 release.
- Preserves the r35 candidate, archives, n8n/PostgreSQL resources and rollback image.
- Adds exact-candidate runtime, hardening, isolated backup/restore, public booking and release-gate evidence.

## Candidate

- Tag: `neoworx-hyperlevel:node2240-candidate-20261214`
- Source: `ff43232cb3a103a3ee54322ee5d5979cc8886d22`
- Digest: `sha256:0597efac97590a9cba65016d6707f2818815ce6cb813d0bb870366ff35e80589`
- Rollback: `neoworx-hyperlevel:english-501e100-teamcal-r35`
- Rollback digest: `sha256:7afa5586ddbb932f6703e4d7710ec05c53b0758f2402ecd862502fbd113695de`

## Evidence

- Build, typecheck, license check, CycloneDX/SPDX SBOMs and Trivy scan: PASS; zero recorded findings.
- Existing focused regression: PASS, 7 suites and 111 tests.
- Exact-candidate disposable runtime: PASS with UID 1000, read-only root, dropped capabilities, no-new-privileges, isolated network/volumes, health and restart.
- Exact-candidate fictional public journeys: PASS for English default, German override, booking, management and cancellation.
- Isolated backup archive and restore volume: PASS; restored candidate health HTTP 200.
- DNS A and external HTTPS checks: PASS for `app.neoworx.ai` and `aios.neoworx.ai`.

## Open gates

- Complete and accept the release-surface regression/browser evidence for the exact final candidate; unrelated provider-suite failures are not being relabeled as release approval.
- Complete read-only RackZar host, Caddy, Compose, effective-runtime, dependency, backup, monitoring and recovery attestation from an SSH session with access to the authorized key.
- Obtain reviewer approval before any push, merge or deployment.

## Safety

No production deployment, image publication, merge, push, n8n/PostgreSQL change, credential exposure or existing archive/volume modification occurred.
