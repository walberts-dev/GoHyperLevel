# AIOS Integration Register

Reviewed: 2026-12-15

## Multi-venture routing decision

NeoTalent OS is a shared recruitment engine for Walberts Ventures, but integrations are venture-scoped. Every outbound email, founder notification, calendar event, CRM operation and optional LLM call must carry an explicit `venture_id` and resolve a matching configuration in `server/services/venture-integrations.ts`.

| Boundary | NeoWorx configuration | Other ventures | Safety rule |
| --- | --- | --- | --- |
| Email and sender identity | `neoworx-ai` only; existing NeoWorx business sender remains private | Not configured | Missing sender or email reference blocks the send; no fallback |
| Founder notifications | NeoWorx recipient references only | Not configured | Missing recipient reference blocks notification |
| Calendar | NeoWorx calendar credential and calendar ID only | Not configured | Missing calendar reference blocks event creation |
| CRM | NeoWorx HyperLevel reference only when privately bound and approved | Not configured | Missing venture CRM reference blocks CRM action |
| LLM | Optional sanitized NeoWorx reference; Groq remains disabled | Not configured | No provider fallback or applicant-data leakage |

The registry contains opaque credential references only. Secret values, OAuth tokens and mailbox/calendar contents remain in the target encrypted credential store. No additional account, subscription or venture configuration was created. Shared templates use venture-provided branding; absent configuration is non-operational and fails closed.

## Current activation status

- NeoWorx `neoworx-ai`: routing policy prepared and unit-tested; live external action binding remains approval-gated.
- Other ventures: intentionally absent and blocked.
- NTOS Stage 1: preserved live.
- NTOS Stage 2 and external communications: inactive until the consolidated owner acceptance and final approval. The technically accepted NTOS implementation is now frozen; activation/public advertising approval is withheld until January 2027, with a target recruitment campaign launch of 2027-01-11.

## 2026-12-15 verification checkpoint

- n8n MCP: **PASS** — authenticated workflow discovery returned the existing NTOS and NeoWorx workflows.
- Baserow MCP: **PASS** — database `523783` returned `Candidates` (`1135267`) and `Applications` (`1340503`); the five existing private Applications views remain present (`2799864`–`2799868`).
- Safe inactive scaffolds remain prepared: `NeoWorx Gmail Send-Only Draft` (`n7jHUSTVx2k7Mafy`) and `NeoWorx Calendar Scheduling Draft` (`olea24wclrKTGAzZ`). Both are unpublished; their HTTP Request nodes remain disabled and synthetic-only.
- Owner-confirmed credential state: `NeoWorx AI — Gmail Send Only` and `NeoWorx AI — Google Calendar Scheduling` were created and authorized privately. Independent persisted verification confirms the calendar event and FreeBusy bindings, calendar ID `neoworx.ai@gmail.com`, and timezone `Africa/Johannesburg`; Gmail creation/authorization remains owner-confirmed because credential CRUD is not exposed through MCP. The broad legacy business-sender credential was not modified.
- Scope gate: Stage 1 remains preserved/live; Stage 2, external email, notifications and calendar events remain inactive and no real communication was sent.
- Consolidated synthetic no-send acceptance: **PASS** — n8n executions `58` (deterministic NTOS assessment), `59` (client qualification), `60` (Gmail scaffold) and `61` (Calendar scaffold). No database writes, messages or calendar events occurred; human selection remained null.
- Dependency separation: **PASS** — HyperLevel CRM and Google Sheets are client-acquisition dependencies only. NTOS recruitment has no technical dependency on either system; its remaining gates are NeoWorx Gmail/Calendar private authorization, no-send acceptance and Stage 2 approval.
- n8n REST probe: `/api/v1/credentials` and `/rest/credentials` both returned `401` without an authenticated admin session. No bypass or token inspection was attempted.
- Preview comparison: NeoBotics remote branch/deployed preview both resolve to `b0452dec0afe4ae593649beed7eea3aec3f58c8f`. NeoStorage recovery found the functional branch `build/year-end-mvp-20261020` at `a7e9b3e1036b3d99d54b167ca4672f014eadaa3a`, three commits ahead of the existing release branch. The protected production preview returns 200 but its `/marketplace` production route renders `ComingSoon`; no deployment was performed. See [recovery evidence](releases/evidence/2026-12-15-neostorage-recovery.json).
- NeoStorage preview update: protected branch `codex/neostorage-protected-preview-20261215` at `f856486995ea111661a8466241f3a5e4258e4b02` is READY at `https://neostorage-staging-pkwnl6xzu-walberts-dev-projects.vercel.app`. The functional UI renders, while hosted buyer/supplier acceptance is blocked by missing `/api/v1` routes; the local SQLite/demo adapter was not promoted or treated as production infrastructure. Public ComingSoon behavior remains preserved on the original branches.
- NeoStorage visual/STOWIE recovery: approved visual reference remains Lovable/main `8fa05e38c74346b0c21822c2bf6b15f492ed5e02`; functional source remains year-end `a7e9b3e1036b3d99d54b167ca4672f014eadaa3a`; the most advanced recovered local visual-plus-functional candidate is now preserved in isolated snapshot `C:\\Users\\Walberts\\Documents\\ChatGPT\\NeoStorage-Recovery-20261215`, mirrored to MEGA with a zero-mismatch SHA-256 manifest, and committed/pushed privately as `recovery/codex-desktop-20261215` at `4fce594b3a0dd79d68d10a54ad0f4871eff4a551`. The isolated preview `http://localhost:5173/` passes current desktop 1440x1000 and mobile 390x844 acceptance, including STOWIE and the host journey. Full AI/memory/tool/upload behavior and founder visual acceptance remain open; reconciliation is gated until acceptance. Original D: visual assets remain backed up to MEGA with 36/36 SHA-256 matches.
- NeoStorage Codex recovery evidence: [2026-12-15 Codex Desktop recovery](releases/evidence/2026-12-15-neostorage-codex-desktop-recovery.json). The source worktree and session records remain untouched.
- NeoStorage master baseline: branch `codex/neostorage-master-baseline-20261215`, latest committed baseline `fc951e512db3471cb3df1462eb7b6263f65bc2df`, now has local preservation/preview evidence linked at `releases/evidence/2026-12-15-neostorage-recovery-preservation.json`. The private recovery branch and MEGA snapshot are separate provenance records; no public route, production branch or deployment was changed.

## WVOS mobile command centre

- The original local implementation remains authoritative at `C:\WVOS\dashboard`
  (development branch `codex/wvos-holiday-mobile-20261215`, commit
  `0b77c903bfbff340da3a9a00697494c8a432e261`) and is healthy at
  `http://127.0.0.1:4186`.
- The five-section mobile information architecture, issue traceability and
  copy-only `Resolve with AI` packet action are implemented and locally browser
  accepted. The provider-independent boundary and rollback evidence are
  recorded in [the WVOS mobile command-centre backlog](wvos-mobile-command-centre-upgrade.md).
- Hosted deployment remains blocked pending an authorized target, authenticated
  HTTPS/RBAC, isolated persistence, secret management, backup/restore,
  monitoring and RackZar attestation. The loopback server is not exposed.
