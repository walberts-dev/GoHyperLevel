# Node 22.24.0 Candidate Procedure

Status: candidate built and locally validated; production release gates remain open.

This procedure is for a separate HyperLevel candidate only. It must not replace or modify the preserved `hyperlevel-local-release` artifacts, production services, n8n, PostgreSQL or existing backups.

## Procedure

1. On the existing authorized Docker or CI environment, check out the reviewed working tree and confirm the source commit before building.
2. Create a new candidate namespace or tag. Do not overwrite the existing `patched-final` or `teamcal-localisation-r35` artifacts.
3. Pin the runtime bases to `node:22.24.0-bookworm-slim` and `node:22.24.0-alpine`, resolve immutable image digests, and record the digests in the candidate manifest.
4. Build the candidate without publishing it. Record image IDs, source commit, base-image digests and SHA-256 hashes for exported artifacts.
5. Run the existing vulnerability scans and compare findings against the accepted baseline. Generate an SPDX or CycloneDX SBOM and retain it with the candidate evidence.
6. Verify Node and OpenSSL versions in each runtime image, then run the existing application regression, English/German booking, security and container-hardening checks.
7. Run isolated staging acceptance with fictional data only. Verify startup, persistence, restart recovery, backup restore and rollback without touching production resources.
8. Record pass/fail evidence and review the four HIGH Node advisories before any deployment decision. The advisory is now resolved by Node `v22.24.0`; a passing candidate still does not authorize production deployment.

## Required evidence

- Immutable runtime image digests and exported artifact hashes.
- Vulnerability scan output and SBOM.
- Node/OpenSSL runtime output.
- Functional, security, staging and recovery results.
- Rollback reference to the preserved v22.23.5 candidate.
- Reviewer decision: `GO` or `NO-GO` for a separately authorized deployment.

## Current review status

The exact candidate was built from `ff43232cb3a103a3ee54322ee5d5979cc8886d22`, scanned with zero recorded Trivy findings, and exercised in disposable hardened containers. Runtime, restart, isolated backup/restore, rollback identity, and fictional public English/German booking journeys pass. The broad repository-wide suite was not accepted as release evidence because it entered unrelated provider/integration tests and produced failures; the release-surface regression/browser gate remains open until its complete result is recorded. RackZar attestation also remains open because the authorized key was not available to the isolated elevated shell.
