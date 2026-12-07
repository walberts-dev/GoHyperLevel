# NeoWorx release gate verification, 3 December 2026

**Production: NO-GO. Isolated fictional-data staging: executed.** Tenant/cloud isolation, privacy teardown, the MCP sweep, bilingual Chromium, actual image rollback and separate-volume backup restoration completed. The full application run still records failures, including a new bundle-budget regression, and the actual image has unresolved serious vulnerability findings. Passing isolation does not waive those gates.

Application source: `fef7348ab829cfa9f54bb24c28ad9cc3cda2a17f`, replacing the original `d91fcf6` candidate. Starting branch head: `20a924a`. The later evidence, staging configuration and test-fixture corrections do not change the application code in the built image. Production/RackZar was not accessed; PR #1 was not merged. ChatGPT subscription sign-in and the bridge stayed disabled.

## Complete native gates

All runs used Node 22.23.5, the unchanged lockfile, `--maxWorkers=1 --no-file-parallelism`, original assertions and native timeouts. Final security gates ran separately, without test-name filters. The full application command contained **no file or name filter**. Memory controls were `NODE_OPTIONS=--max-old-space-size=2048`, `MALLOC_ARENA_MAX=2`, `MALLOC_TRIM_THRESHOLD_=131072`.

| Gate on application source `fef7348` | Actual final result | Duration |
| --- | --- | --- |
| Tenant isolation | **11 passed**, all tests executed | 7.5 minutes |
| Cloud isolation | **9 passed**, all tests executed, including deletion and cross-customer mutation/read sweeps | 4.3 minutes |
| Privacy coverage | **11 passed**, teardown completed within the unchanged limit | 0.5 minutes |
| MCP sweep | **13 passed**, dynamically enumerated catalogue, malformed inputs, audit/read-only and isolation assertions retained | 2.5 minutes |
| Full application | **430 files: 417 passed, 12 failed, 1 skipped. 6,017 tests passed, 21 failed, 8 skipped** | 69 minutes |
| Native i18n audit | Passed | Complete declared namespaces |
| TypeScript | Passed | Server, web and scripts |
| Actual Docker production build | Passed | Vite, server TypeScript, form runtime, licence check and locked runtime prune |
| Bilingual Chromium | **12 screen/route checks passed**, no page errors | English and German |

There was no additional cgroup OOM kill in any completed final gate or the full run. Memory samples include reclaimable filesystem cache; they are not a process heap measurement. [Structured results](evidence/2026-12-03/test-results.json) record commands, source IDs, timestamps, counts, resource observations and raw-log checksums. Native skipped cases remain visible; no skip was added to obtain these results.

## Original failures and investigation

Original unfiltered runs at `20a924a` are retained separately:

- Tenant isolation: 10 passed, 1 failed. Four foreign-row differences concerned webhook/rest-hook delivery status. A controlled barrier test demonstrates that a previously queued tenant B delivery can finish after a snapshot and be misattributed to tenant A's next request. The harness now blocks native HTTP/DNS with the existing outbound guard and awaits existing event completion before snapshots and after attempted routes. Every attempted route, candidate identifier, snapshot table and assertion remains.
- Cloud isolation: incomplete IPC failure; the 8 GB cgroup reached its limit, and `oom_kill` increased. A 2 GB V8 cap alone reproduced the failure. Repeated schema PRAGMAs churned prepared statements outside the bounded JS heap. Schema metadata is now cached with SQLite `schema_version` invalidation. A regression test creates and alters a table and proves that both metadata and foreign snapshots still include it. The completed final cloud gate passes; original OOM evidence remains.
- Privacy: all 11 assertions passed, but the original teardown exceeded 10 seconds. Blocking fixture outbound native HTTP/DNS let queued deliveries settle and teardown complete without increasing its timeout.
- MCP: native worker `SIGSEGV`, reproduced by a standalone SQLite FTS insert with temporary write triggers on FTS shadow tables. The same insert without that instrumentation succeeds. Normal-table triggers remain; virtual/shadow-table content digests detect their changes without unsafe triggers. Regression checks cover ordinary writes, FTS writes/deletion and reset. The completed unfiltered sweep passes.

These are evidenced fixture/instrumentation defects or resource failures, not an assumption that all security failures are harmless. App authentication, permission checks and account scoping were not relaxed.

## Full-suite comparison and new failures

Historical v1.0.77 evidence attempted all 425 files and recorded 6,000 passed, 11 failed, 8 skipped, privacy teardown timeout and incomplete MCP validation. It was not a clean baseline.

A fresh checkout of **`09ea313839fcc83c9c05b040aec32c392f5d0691`** reran all assertions in the **12 files failing in the completed candidate run**, using the same Node/dependencies and worker controls: **252 passed, 6 failed**, no skips. This comparison is not represented as a second full upstream run.

| Failure group in the complete candidate run | Assertions | Origin / disposition |
| --- | ---: | --- |
| Presence task-area mapping | 1 | Reproduced upstream; unresolved |
| Birthday/date catch-up workflows | 2 | Reproduced upstream; fixture dates versus actual creation times remain unresolved |
| Workflow appointment cancellation | 1 | Reproduced upstream; actual `confirmed` versus expected `cancelled`, unresolved |
| Spatial hover styles | 1 | Reproduced upstream; unresolved |
| Custom-role expectation | 1 | Reproduced upstream. The implementation explicitly grants legacy contacts access to tasks; the original assertion omits tasks. Additional negative access checks pass, but the baseline assertion is retained and not waived. |
| Companion/Jarvis German-copy expectations | **10 new** | New profiles now intentionally save English. With explicit saved German choices and otherwise unchanged assertions, a controlled repeat passes **77/77**. Existing German-copy fixtures are updated to select German explicitly and assert the initial English default; an additional bilingual name/persistence regression is added. The first diagnostic attempt hit disk `ENOSPC` and skipped fixture-dependent cases; it is preserved and is not counted as a passing run. |
| First-download JS budget | **1 new** | **164,696 bytes gzip**, limit **163,840**: exceeds the unchanged budget by **856 bytes**. Upstream passes. **Unresolved regression**; the threshold was not increased. |
| Agency tab source-reader | **2 new** | Its regex only recognised untranslated literals after native `t()` wrapping. It now reads both forms, preserving all tab/count/group assertions. |
| Documentation index | **1 new** | The localisation register was absent from README's documentation table; link added. |
| OSS scanner | **1 new** | A fictional test password matched the generic secret heuristic; it now uses an explicit `test-` fixture prefix recognised by the existing rule. No real credential existed; the scanner rule is unchanged. |

Thus **6 failures reproduced upstream and 15 were new** in the preserved complete run. Later focused repairs cover **127 passing tests across seven files** (latest completed outcome per file), including a new bilingual Companion persistence case. Fourteen of the fifteen new assertion failures are repaired; the new bundle assertion remains open. The first focused run had a separate public-advisory-IP OSS heuristic failure; its documented native allow annotation preserves all vulnerability fields, and the unchanged OSS suite then passes 11/11. [Focused results](evidence/2026-12-03/focused-repairs.json) and the progress register preserve these details; they do not rewrite the original 21 failures or constitute a second full run. The new bundle regression and the six baseline assertions require resolution/assessment before production. Demo and Docker parsing failures from the historical run did not recur; `.env.example`'s stray uncommented line was corrected without changing values.

## Actual image, SBOM and vulnerability checks

[Immutable manifest](neoworx-english-candidate.json) and [recorded recipe](evidence/2026-12-03/resolved.Dockerfile): pinned Node 22.23.5 builder/runtime indexes, unchanged lockfile, clean Git archive, `linux/amd64`. The Cloud session CA was mounted only as a BuildKit secret during npm steps; TLS verification remained enabled. Normal npm installation failed before this trust adjustment. The default Docker driver cannot export OCI directly; Docker-save content was converted to OCI with every rootfs diff ID and every blob digest checked.

- Candidate Docker **config ID**: `sha256:1bbceac989869cea0a8577dce7e1d79fbc51e171dc6d422bceaba5d92918326c`.
- Candidate **OCI manifest**: `sha256:1c91f9d517321bccf25a86fd2f8b0905aea12c21a425d7c512b43e2720e880ed`.
- Prior application source: `d91fcf6906342e7ee72b65782801e341fadb641f`; prior OCI manifest: `sha256:5193cece8be69a7dfcff84090e84741ccab60ab90062bf3429339c11988dda60`.
- These are **local verified artifacts, not published registry references**. Config IDs and manifest digests are recorded separately. The actual candidate reloaded with the identical config ID after archiving. Both OCI archives and the corresponding candidate source archive remain retained privately in Cloud.
- Syft **1.57.2** generated [CycloneDX](evidence/2026-12-03/candidate.cdx.json) and [SPDX](evidence/2026-12-03/candidate.spdx.json) from the actual image. Its optional update lookup was blocked; SBOM generation exited successfully. Official scanner download checksums were verified.
- Trivy **0.77.0**, official database updated 3 December 2026: **1 CRITICAL, 36 HIGH, 29 MEDIUM, 11 LOW** findings. [Full findings](evidence/2026-12-03/candidate-trivy.json) retained; scan exit 1. One public SSRF advisory example address has a documented native `oss-check: allow` annotation for the repository public-IP heuristic; all vendor fields decode identically to the raw report. This is not a vulnerability exception. The default DB mirror was denied; the official GHCR DB succeeded. No serious result is excluded.
- The critical `cross-spawn` finding is in bundled global npm and describes Windows batch-file command injection; this candidate is Linux. That context is recorded, **not an approved exception**. High findings include Alpine BusyBox/OpenSSL and global npm dependencies. Runtime application advisories also remain. Do not infer non-exploitability or production approval from package location.
- `npm audit`: all locked dependencies **4 critical, 1 high, 6 moderate, 2 low** package findings; runtime-only **5 moderate**. Both [full audit](evidence/2026-12-03/npm-audit-all.json) and [runtime audit](evidence/2026-12-03/npm-audit-runtime.json) are retained. The lockfile is identical to upstream, so versions are pre-existing; that does not establish safety. No upgrades, automatic fixes or security exceptions were applied.

## Isolated staging, rollback and restore

Only fictional local accounts/data and separate Docker volumes/networks were used. Host access was loopback-only. The application ran as UID 1000. ChatGPT features returned `off_env`; persisted `bridge_enabled` was false; start/pairing calls returned 403. No personal identity-provider or subscription account was connected.

API checks passed for new-user English, English/German preferences across restarts, restricted-member administration/write denials, foreign-account contact reads/deletion, account selection and preservation of the foreign record. Bilingual Chromium passed Agency sign-in/SSO form, MCP setup/form, partner links, SaaS, Agent templates and public/protected portal routes. [Browser results](evidence/2026-12-03/browser-results.json) and [screenshots](../assets/english-localisation/release-gate-2026-12-03/) are retained.

Initial Docker attempts exhausted the managed 7.9 GB `vfs` disk. Source/logs/volumes and verified OCI artifacts were preserved. Building the prior image after releasing the archived candidate's daemon copies succeeded. Helper-container backup attempts still exceeded capacity; the final rehearsal used stopped-container `docker cp`, a checked host backup and one application container at a time. All failed attempts remain in private logs.

**Actual image rollback passed** in about **10.28 seconds**, retaining original and post-backup fictional records plus a saved German choice. **Backup restoration passed** in about **3.70 seconds** after start, using another volume: original records and English preference returned, and the post-backup marker was absent. SQLite integrity and full backup file checksums were verified; the full data directory, including `secret`, was preserved. No configured provider credentials/data key existed in this fixture, so this does not claim an external-credential recovery test. The original volumes were untouched. Both versions kept sign-in/bridge disabled.

Disk pressure temporarily produced `degraded: disk` health responses; after releasing the archived prior image's daemon storage, **strict health returned 200 `ok`**. The staging service was then stopped. The prior OCI archive is retained even though its daemon copy was removed to recover disk space. [Staging results](evidence/2026-12-03/staging-results.json) and the [deployment/rollback procedure](neoworx-english-staging.md) distinguish these recovery operations from a production rollout.

## Remaining blockers

1. Assess/remediate the actual image's serious vulnerabilities; no exception is accepted. Dependency/base changes need a separately scoped, reviewed candidate under the existing restriction on upgrades.
2. Resolve the new bundle-budget regression and the six reproduced baseline assertions. Complete a final full run after any application change; focused repairs do not make the preserved full run green.
3. Finish residual built-in/extension MCP metadata, generated summaries and unrecognised provider diagnostics. English proactive digest composition also needs explicit bilingual coverage; stored customer content and statutory legal wording must not be rewritten. Comprehensive English coverage is not claimed.
4. Keep ChatGPT sign-in/bridge disabled pending the separate compatibility, approval and credential-security review. There is no environment lock for `bridge_enabled`; verify persisted state before any future rollout.
5. Any future production decision needs reviewed registry publication/identity verification, adequate staging capacity and an approved release. None is implied here.

Raw native logs, JSON, failing attempts, resource samples and checksum records remain under `/workspace/work/release-gate-20261203/`. Public evidence excludes fixture credential material and transient proxy addresses. No tests were suppressed and no financial, legal, authentication, schema, dependency or API-identifier changes were made to obtain a passing gate.

The write-tracker regression also covers writes that leave contents unchanged: native SQLite change-counter accounting supplements the virtual/shadow digests while accounting for ordinary trigger-ledger writes. Both instrumentation regressions pass, and the separate **complete MCP sweep passes 13/13 again** with this stronger instrumentation. [Repeat evidence](evidence/2026-12-03/mcp-strengthened.json) retains the exact command and result. The application source in the image is unchanged.
