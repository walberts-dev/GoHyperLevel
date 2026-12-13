# Secure n8n control bridge

## NTOS end-to-end operational readiness (11 December 2026)

The post-acceptance review is recorded in [NTOS operational readiness](ntos-recruitment-operational-readiness.md) and [its evidence register](releases/evidence/2026-12-11-local-ntos-operational-readiness.json). Stage 1 remains live for the approved advertising window. Synthetic cleanup is owner-controlled because the current Baserow credential cannot delete. Founder review uses the existing Candidates and Applications tables and Review Packet JSON; no separate dashboard service is required. Applicant acknowledgement, founder notifications, shortlisting, personalized communication, interview scheduling, assessment, selection and onboarding are prepared as human-led procedures only. Stage 2 remains inactive and unpublished, and no automated external communication is active.

The mandatory final-completion design is in [NTOS final completion plan](ntos-final-completion-plan.md). The audit found one inactive historical scorer (`oGEizJRVRBDPmeO6`) with a placeholder table and simplistic years-of-experience rule; it is not reused for production. Role-specific evidence scoring, Stage 2 scoring, review views, AI extraction, email delivery, calendar actions and communication history remain inactive until the owner approves the minimal schema/credential gates. Stage 1 is not modified.

This repository uses n8n's official public API and native instance-level MCP. The primary Codex path is native n8n MCP with OAuth; the API wrapper in `bridge/n8n-control.mjs` is the controlled fallback and for deterministic local template operations.

## Fastest Codex connection

1. Sign in to `https://aios.neoworx.ai` as the owner.
2. Open **Settings → Instance-level MCP**, enable MCP access, then select **Connect a client → Codex → OAuth**.
3. In a separate PowerShell session, run:

```powershell
codex mcp add n8n --url "https://aios.neoworx.ai/mcp-server/http"
codex mcp login n8n
```

4. Approve the OAuth request in the browser. Never paste the OAuth result, access token or refresh token into chat or source control.
5. In **Settings → Instance-level MCP → Access**, expose only the synthetic acceptance workflow initially. Leave all customer-facing workflows disabled until backup/recovery acceptance and review are complete.

n8n's native MCP supports workflow search, workflow-level exposure, testing, and workflow creation/editing. The refreshed registry exposes 23 official tools, including `search_workflows`, `create_workflow_from_code`, `update_workflow`, `validate_workflow`, `test_workflow`, `execute_workflow` and `get_workflow_execution`. `execute_workflow` defaults to the published workflow, so use manual/test mode for unpublished acceptance workflows. The official n8n documentation says the instance endpoint ends in `/mcp-server/http` and documents Codex OAuth/API-key setup.

## API fallback

Create an expiring, minimum-scope n8n API key privately under **Settings → n8n API**. Use only the scopes needed for the current acceptance phase: `workflow:list`, `workflow:read`, `workflow:create`, `workflow:update`, and `execution:list`/`execution:read` if execution verification is required. Do not grant credential, community-package, user, project, delete, or activation scopes unless a separately approved operation needs them.

Store the key in a user-only or root-only file outside the repository and set `N8N_API_KEY_FILE` to that path. The bridge never accepts inline keys, prints keys, or writes secrets to workflow JSON. Example:

```powershell
$env:N8N_BASE_URL = 'https://aios.neoworx.ai'
$env:N8N_API_KEY_FILE = "$env:USERPROFILE\.config\neoworx\n8n-api-key"
node bridge/n8n-control.mjs list
```

Record in KeePassXC: `n8n / API key / Codex control bridge`, creation date, expiry, granted scopes, storage path, and rotation/revocation steps. Do not record the value in this repository or chat.

## Workflow controls

- `audit <file>` performs a local security review before import.
- Imports and updates force `active: false` and reject embedded secrets, non-core/community nodes, code/command/file/SSH nodes, insecure/private request targets and credential data.
- External HTTPS hosts and dynamic request targets are review findings and require explicit approval.
- `test` requires `--confirm-test`; `activate` requires `--confirm-activation`.
- There is no delete command in the bridge. Destructive changes remain human-only.
- Use only templates in `integrations/n8n/` for the initial NTOS activation. They currently use core Webhook, HTTP Request and Manual Trigger nodes and contain placeholders rather than credentials.

## Backup and recovery gate

The dedicated n8n repository is now active at `WALBERTS VENTURES/INFRASTRUCTURE/BACKUPS/n8n`, separate from the HyperLevel repository. The first local and MEGA backups, scoped n8n retention, both repository integrity checks, PostgreSQL dump restore and isolated pinned-n8n startup passed. Keep the restore volume disconnected from production. Record only hashes, timestamps, snapshot IDs and pass/fail evidence. Real applicant or client data remains prohibited until a human approves each production workflow and transfer.

The n8n encryption key remains in the root-only VPS environment file and in the separate KeePassXC escrow entry. Do not rotate it during backup acceptance; changing it without a planned migration can make existing n8n credentials unreadable.

### KeePassXC recovery notes

Maintain one private `NeoWorx AIOS / n8n control bridge` entry and one private `NeoWorx AIOS / n8n backup` entry. Record the endpoint, OAuth client/session recovery instructions, owner account, expiry/rotation date, MCP exposure scope, and the path to the root-only n8n environment file. For backup recovery record the MEGA path, Restic repository ID, Restic password-file path, rclone config-password path, Healthchecks file paths, retention policy, last snapshot IDs and the isolated-restore procedure. Never store OAuth access/refresh tokens, API keys, MEGA passwords, Restic passwords, n8n encryption keys or database passwords in this repository, chat transcripts or workflow JSON. Rotate/revoke the MCP authorization and update the private notes if the owner account or endpoint changes.

## ChatGPT Plus assessment

OpenAI's current documentation supports local MCP apps inside Desktop-only plugins, but custom MCP server connections and full write-capable MCP are documented for Business and Enterprise/Edu workspaces; Pro can connect custom MCP servers with read/fetch permissions. Plus availability for a private custom write-control plugin is therefore not established and must not be treated as supported. Do not add a third-party local MCP component. Use native Codex OAuth first; revisit a ChatGPT Desktop plugin only if the account UI explicitly provides the required plugin/MCP creation permission.

## NTOS activation order

1. Complete n8n backup/recovery acceptance with fictional data.
2. Connect the existing Tally form and Baserow database using least-privilege credentials stored in n8n/KeePassXC, never in workflow JSON.
3. Import one synthetic NTOS workflow, run the audit, validate it, test it manually, inspect the execution and leave it inactive.
4. Obtain human approval before enabling any webhook or production-facing workflow.
5. Revoke temporary test credentials and record the final credential inventory and recovery notes.

## Verified NTOS acceptance

The six audited templates are imported and remain inactive. The synthetic recruitment acceptance workflow is `NTOS: Synthetic applicant to Baserow` (`oGEizJRVRBDPmeO6`). It accepts a webhook-shaped Tally fixture, stores the raw applicant through the existing core Baserow node, and calculates a deterministic score. Validation and pinned manual execution passed with fictional data only; the observed result was `candidate_score=80`, `candidate_status=screening`, `synthetic_test=true`, and no live Baserow write.

The installed n8n instance does not include the Tally community trigger. Keep the existing Tally form integration at the webhook boundary unless a separately approved package installation is required. Essential private setup still outstanding: the Baserow token, existing applicants table ID and field mapping, Tally webhook/signature configuration, and the HyperLevel API credential/base URL used by the six imported templates. The OAuth grant currently includes broad workflow publish, activation, delete, sharing and redaction-control scopes; those capabilities remain unused and human approval is required before any live activation.

## Individual KeePassXC entries and recovery

Create or verify these separate entries. Store values only in KeePassXC or the designated root-only n8n files; never copy them into workflow JSON, Git or chat.

1. **NeoWorx AIOS / n8n / Codex MCP OAuth** — record endpoint `https://aios.neoworx.ai/mcp-server/http`, owner, connection date, granted scope review, and next review date. Recovery: revoke the n8n instance MCP client authorization, remove the local Codex server entry, re-enable only the required synthetic workflow exposure, re-run `codex mcp add n8n --url ...` and `codex mcp login n8n`, then verify discovery without publishing or activating workflows.
2. **NeoWorx AIOS / n8n / NTOS Baserow** — record credential type `baserowTokenApi`, Baserow base URL, existing database/table IDs, least-privilege scope, owner, creation/expiry date and n8n credential name. Recovery: issue a replacement database token limited to the applicants table, update the n8n credential privately, run the synthetic duplicate/persistence check, confirm the result, then revoke the old token.
3. **NeoWorx AIOS / Tally / NTOS applicant webhook** — record form ID, production webhook URL `https://aios.neoworx.ai/webhook/ntos-tally-applicant`, expected POST fields, signing mode and secret location. Recovery: rotate the Tally signing secret, update the private verifier/configuration, send one synthetic signed request, confirm rejection of an invalid signature, then retain only the new secret.
4. **NeoWorx AIOS / HyperLevel API** — record credential name, approved base URL, allowed hook actions, owner, expiry and revocation path. Recovery: issue a scoped replacement, update the six inactive workflows, run fictional tests, verify no production activation, then revoke the prior credential.
5. **NeoWorx AIOS / n8n / Founder notifications** — record the approved delivery channel, founder recipient, credential name, sender identity, rate limits and expiry; never store message-service tokens in this repository. Recovery: issue a replacement delivery credential, send one synthetic failure and one recovery notification, confirm delivery privately, then revoke the old credential.
6. **NeoWorx AIOS / n8n / Backup recovery** — retain the existing MEGA/Restic repository path, repository ID, root-only password-file paths, retention and last snapshot IDs. Recovery: restore into isolated volumes only, verify PostgreSQL and n8n health, keep production volumes disconnected, and rotate the affected secret if exposure is suspected.

Credential rotation acceptance is: replace privately, run synthetic verification, confirm failure/recovery behavior, record the new expiry and revoke the old material. No activation is permitted if the old credential remains valid without an approved overlap window.

### Recovered original NTOS migration

The preserved local workflow `NTOS-Local-Recruitment-v1.json` remains unchanged and inactive at local workflow ID `wFD1llnKVOKDkN0I`. Its verified graph contains 27 nodes and 24 main connections, including the existing replay guard, exact-email candidate reuse, immutable application row, founder evidence packet and human-review status. The verified Baserow mapping is database `523783`, Candidates table `1135267`, and Applications table `1340503`; no genuine applicant rows were changed.

An inactive production staging copy was created through the authenticated native n8n MCP connection as `NTOS - Original Recruitment v1 - PRODUCTION STAGING COPY`, workflow ID `E2CgxIuiobOfzY4Z`. The copy contains the restored 27-node graph plus one staging webhook ingress, remains `active=false` and `not_published`, and has no credentials attached. The six generic CRM templates remain inactive and were not modified. This is a migration copy, not a rebuild or activation.

The additional `Tally direct intake webhook (staging)` route is `https://aios.neoworx.ai/webhook/ntos-recruitment-v1`. It is staged only; webhook authentication is not configured, and no Tally delivery was sent. The existing Make/ActivePieces path remains unchanged until a private signed synthetic delivery proves the direct path. The stable production question keys are still unknown; the first synthetic delivery must record them before live mapping is enabled.

Required private setup is: attach a cloud n8n `baserowTokenApi` credential limited to read/create on database `523783`, Candidates `1135267`, and Applications `1340503`; configure Tally `RGQv44` webhook signing/authentication; send one synthetic event with submission ID `NTOS-SYNTHETIC-PROD-001` and an `.invalid` email; record stable question keys; then run first-write, exact-replay, duplicate-candidate, partial-failure/retry and founder-review acceptance. Create/verify KeePassXC recovery entries for the Baserow credential and Tally signing material. Obtain explicit human approval before publishing, activating, sending founder notifications or processing real applicant data.

Evidence: [recovered NTOS migration](releases/evidence/2026-12-08-local/ntos-original-migration.json).

### Tally HMAC execution-12 review

Execution `12` received a real Tally-shaped payload with both the `tally-signature` header and the n8n-generated Base64 SHA-256 HMAC. The comparison failed and the workflow correctly returned through the invalid-signature branch before normalization, founder-packet generation or any Baserow read/write. The 16 captured NTOS question keys remain preserved in [the mapping evidence](releases/evidence/2026-12-08-local/ntos-final-tally-mapping.json), but are not marked verified for activation until signature authentication passes.

The n8n Webhook node has Raw Body enabled and produced binary `data`. The recorded binary length and HTTP `Content-Length` are both 32,767 bytes, and those bytes exactly equal UTF-8 `JSON.stringify(body)` generated from the parsed webhook object. The installed n8n source confirms Raw Body stores `req.rawBody` as Base64 binary data and Crypto v2 decodes that data before `createHmac().update(...)`. The actual Tally payload contains one non-ASCII code unit; the earlier PowerShell fixture was ASCII-only and self-signed the exact bytes it sent, so its PASS did not prove Tally serialization parity.

The concrete remaining boundary is Tally's specific webhook delivery: either its webhook-specific signing secret differs from the secret used by the synthetic test, or its documented `JSON.stringify` example differs for this Unicode-bearing delivery. No credential error is assumed. Tally's API identifies each webhook and its delivery events separately; the retry endpoint is scoped to one `webhookId` and `eventId`, so it can be used without retrying other form integrations after the direct webhook is identified. [HMAC evidence](releases/evidence/2026-12-08-local/ntos-tally-hmac-execution-12.json)

### Tally webhook-secret synchronization and targeted retry

The current Tally integration may have a different signing secret from the earlier synthetic-test credential. Synchronize it privately; never enter it in chat, source control, execution evidence, or a workflow expression.

1. In Tally, open form `RGQv44` → Integrations → Webhooks and open the enabled webhook whose URL is `https://aios.neoworx.ai/webhook/ntos-recruitment-v1`. Copy the current webhook signing secret. Do not use the older form or webhook secret.
2. In KeePassXC, update the existing NTOS Tally HMAC entry with the current secret. Keep the entry name and recovery notes; replace only the secret value and record the rotation date locally.
3. In n8n, open Credentials → `NTOS — Tally HMAC`, replace the HMAC secret with the same current value, save, and confirm it remains attached to `Verify Tally signature (HMAC)`. Do not change the HMAC algorithm, base64 output, raw-body input, rejection branch, mappings, or publication state.
4. Run the read-only Windows PowerShell probe `scripts/windows/Get-NTOSTallyWebhookDelivery.ps1`. It prompts for the Tally API token privately, identifies the current webhook and failed delivery event, and writes only sanitized metadata to `docs/releases/evidence/2026-12-08-local/ntos-tally-webhook-delivery.json`. It never stores the signing secret, token, payload, answers, or attachment URLs.
5. Retry only that delivery through Tally's webhook event retry action/API. Do not submit another form. If the endpoint is an n8n test URL, arm the test listener first; do not publish or activate the workflow. Acceptance requires a 2xx delivery and a new execution through signature authentication, normalization, and founder-packet generation, while `liveWritesEnabled=false` remains in force and Baserow write nodes do not execute.

Probe command:

```powershell
& .\scripts\windows\Get-NTOSTallyWebhookDelivery.ps1 -OutputPath .\docs\releases\evidence\2026-12-08-local\ntos-tally-webhook-delivery.json
```

### NTOS signed preview acceptance - execution 13 (11 December 2026)

The identified Tally delivery was retried through the existing test listener after the current webhook secret was synchronized privately in KeePassXC and n8n. Execution `13` received a Tally webhook-shaped event with the Tally user agent and signature header present. The HMAC true branch executed; the invalid-signature branch did not. Normalization completed, all 16 configured stable question keys matched by `stable_key`, and the founder evidence packet was generated with human review required and no AI assessment.

The run remained preview-only: `liveWritesEnabled=false`, the workflow stayed inactive and unpublished, Baserow write nodes were not executed, and the preview reported `PREVIEW ONLY - nothing saved or sent`. Existing Make/ActivePieces integrations and all existing data were preserved. Evidence: [NTOS webhook acceptance 13](releases/evidence/2026-12-08-local/ntos-tally-webhook-acceptance-13.json) and [final mapping](releases/evidence/2026-12-08-local/ntos-final-tally-mapping.json).

The remaining commercial gate is a separately authorized synthetic Baserow write-acceptance window covering first write, exact replay, duplicate candidate protection and partial-failure reconciliation. Recruitment activation and real applicant processing remain blocked until that gate and explicit publication/activation approval are complete.

### NTOS Baserow write acceptance - executions 15-19 (11 December 2026)

The existing Baserow token was visually verified with read/create permission on Candidates `1135267` and Applications `1340503`; update and delete remained disabled. The isolated synthetic window passed all four required checks using `.invalid` fixtures: first candidate/application write (execution `15`), exact replay prevention with zero new writes (execution `16`), duplicate-candidate protection through exact-email reuse (execution `17`), and partial-failure reconciliation after an isolated application POST failure (executions `18` and `19`). Founder review remained pending and no messages were sent.

The original fixture, synthetic-write guard, `liveWritesEnabled=false`, `serialExecutionConfirmed=false`, inactive state, unpublished state and original application endpoint were restored. The production webhook was not executed and no genuine applicant records were modified. Evidence: [Baserow write acceptance](releases/evidence/2026-12-11-local-ntos-baserow-write-acceptance.json).

The technical write-acceptance gate is PASS. At that checkpoint, recruitment activation remained subject to final human approval and independent concurrency verification. The subsequent host-level concurrency control and its evidence are recorded below. The comprehensive form `RGQv44` remains preserved as the Stage 2 qualification form. The separate inactive Stage 1 field contract and integration handoff are recorded in [Stage 1 Express Interest preparation](ntos-stage1-express-interest-preparation.md); no intake is published or activated.

The founder-approved Stage 1 form is now identified as `NeoWorx AI — Express Interest` (`rDloJL`, `https://tally.so/r/rDloJL`) with a 14-field contract. Its metadata, actual webhook keys and selectable values still require a sanitized read-only export and one synthetic signed event. Stage 1 will use a separate inactive route and `stage1:rDloJL:<submissionId>` application keys while preserving the unified Candidate record and the unchanged Stage 2 form.

### NTOS Stage 1 metadata reconciliation and mapping capture (11 December 2026)

The completed sanitized export at `releases/evidence/2026-12-11-local-ntos-stage1-tally-form-mapping.json` contains eight entries. Labels, selectable values and webhook keys are absent; eight order/type alignments are therefore candidates only. Six approved fields are unreturned: working arrangement, opportunity preferences, areas of expertise, collaboration models, availability and consent. No block ID is treated as a webhook key. Evidence: [Stage 1 reconciliation](releases/evidence/2026-12-11-local-ntos-stage1-metadata-reconciliation.json).

An isolated inactive and unpublished six-node workflow `I6b8Gqrsw0Jpwe5e` (`NTOS Stage 1 Express Interest - Mapping Capture`) is ready at test URL `https://aios.neoworx.ai/webhook-test/ntos-express-interest-v1`. It uses the existing `NTOS — Tally HMAC` credential, Raw Body, fail-closed 401 routing, form ID validation and a verified 14-key preview normalizer. It contains no Baserow or notification nodes; the route remains inactive while the final Stage 1 normalization/Baserow route is prepared without changing Stage 2.

The synthetic submission completed in execution `20`: signature verification PASS, 45 webhook fields received, 14 primary semantic keys verified, 31 derived checkbox child keys observed, zero writes and zero notifications. Evidence: [Stage 1 webhook mapping acceptance](releases/evidence/2026-12-11-local-ntos-stage1-tally-webhook-mapping-acceptance-20.json). The inactive route now contains the verified preview normalizer and founder-review packet preparation. A safe runtime retest after that update remains pending because the original payload contains bearer-style Tally submission URLs and was not replayed.

Execution `21` reached the updated route and passed receipt, HMAC and field capture, but strict normalization rejected the malformed synthetic email before founder-packet or geographical-review processing. No writes or notifications occurred. Evidence: [Stage 1 normalization acceptance](releases/evidence/2026-12-11-local-ntos-stage1-normalization-acceptance-21.json). Baserow integration remains gated until one corrected `.invalid` email passes unchanged validation.

The corrected sanitized fixture passed in execution `23`: all 14 primary fields were normalized, raw answers were preserved, the founder-review packet was generated, and all seven review-only flags were set without writes or notifications. The inactive route then passed Baserow acceptance: execution `28` created Candidate `38` and Application `6`; execution `29` prevented the exact replay with zero writes; and execution `31` reused Candidate `38` for a new application key and created only Application `7`. Evidence: [Stage 1 Baserow acceptance](releases/evidence/2026-12-11-local-ntos-stage1-baserow-write-acceptance.json).

The synthetic write gate was restored to `acceptanceWriteTest=false`; `liveWritesEnabled=false`, `active=false` and `not_published` were verified. The existing n8n production instance now enforces `N8N_CONCURRENCY_PRODUCTION_LIMIT=1` through a root-only Compose override, covering both intake routes without a new service or schema change. The preserved Stage 2 draft records `serialExecutionConfirmed=true`; Stage 1 inherits the same host-level control. Health, HTTPS and effective environment verification passed. Evidence: [NTOS concurrency acceptance](releases/evidence/2026-12-11-local-ntos-concurrency-acceptance.json).

Direct simultaneous production-webhook testing is deferred until final publication approval because n8n's limit applies to published production triggers and both routes remain inactive/unpublished. No Baserow writes, notifications, genuine applicant processing or activation occurred during the remediation. Final human approval remains required before publication, activation, advertising or applicant communications.

The Stage 1 production path is now prepared but not published: persistence completes before the `200` response, and an explicit `liveWritesEnabled=false` guard fails closed before Baserow writes. The production endpoint is `https://aios.neoworx.ai/webhook/ntos-express-interest-v1`; Tally must send POST requests with the current webhook signing secret, while n8n retains Raw Body and HMAC-SHA256 verification. Stage 2 remains inactive. Evidence: [Stage 1 production preparation](releases/evidence/2026-12-11-local-ntos-stage1-production-preparation.json).

The verified `N8N_CONCURRENCY_PRODUCTION_LIMIT=1` is temporary architecture, not a permanent AIOS scaling design. Future parallel intake requires an approved shared idempotency or database-uniqueness mechanism before raising or removing the limit.

Final Stage 1 activation is recorded: workflow `I6b8Gqrsw0Jpwe5e` is published and active, while Stage 2 remains inactive. The isolated authenticated exact-ID scope produced execution `44` with Candidate `39` and Application `8`, then concurrent execution `46` replayed Application `8` with zero new writes. The temporary scope and disposable signer were removed; the restored published version has the general synthetic rejection, live-write guard, manual acceptance guard and serial-execution guard intact. Public advertising is **GO for Stage 1**. Synthetic cleanup remains separate: Candidate `39`, Application `8`, Candidate `38`, Applications `6/7`, superseded Candidates `36/37`, Applications `4/5`, and prior Stage 2 Candidates `34/35`, Applications `1/2/3`.
