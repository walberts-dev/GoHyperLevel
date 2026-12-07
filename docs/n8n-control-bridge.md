# Secure n8n control bridge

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
