# NeoWorx credential requirements register

Last reviewed: 2026-12-13

This register contains names, scope and recovery locations only. It never contains secret values, tokens, OAuth codes or signing material.

Architecture amendment (2026-12-13): HyperLevel remains the primary CRM. The n8n PostgreSQL-backed queue is the durable intake layer, and the private Google Sheets `Leads` register is an independent secondary sink for redundancy, reporting and emergency access. Any earlier reporting-only or temporary-queue wording is superseded by this amendment; neither system sends customer communications.

| Service / purpose | Minimum permission | KeePassXC entry title | Configuration location | Status / owner action |
| --- | --- | --- | --- | --- |
| Tally client webhook signing | Verify the dedicated `npXRKB` webhook signature only | `NeoWorx AI — Tally Client Enquiry HMAC` | n8n credential `vCtpzfGi2zll09mW`; client capture workflow `KNI64MAvT2CG1Zpm` | **Configured and verified**; do not reuse NTOS secret |
| Tally NTOS webhooks | Verify existing NTOS Stage 1/Stage 2 webhook signatures | `NTOS — Tally HMAC` | Existing NTOS n8n workflows | **Existing and preserved**; do not rotate during client work |
| Baserow NTOS persistence | Read and Create on Candidates `1135267` and Applications `1340503`; no Update/Delete | Existing private Baserow production entry | NTOS n8n workflows | **Verified previously**; no new token required |
| Google Sheets secondary client lead register | Append/update only the dedicated `Leads` tab; no sharing beyond the owner; no communication triggers | `NeoWorx AIOS — Google Sheets Secondary Lead Register` | Spreadsheet `1sY9eeUR_UivVJgwvupwlWLReiOMFHNdanrftBLjS-oM`, tab `Leads`; n8n Sheets sink binding pending | **Prepared and verified:** dedicated register created because the master portfolio register (`17b-mTfTF2FGGoDjJiPHwNeyTlyCp-4aQc2xGx6f-wPw`) had no suitable lead tab. Owner-only/private; 27-column minimal schema; no real rows written. Bind the existing least-privilege connection once to the inactive n8n Sheets sink. |
| HyperLevel client CRM API | Read for preflight; minimum `contacts` and `opportunities` write scope only after acceptance | `NeoWorx AIOS — HyperLevel Client CRM API` | Inactive n8n preflight/write workflows; `https://app.neoworx.ai/api` | **Owner action:** provision location-bound API key privately, assign it to workflow nodes, then run read-only identity/scope probes. Never reuse NTOS Baserow credentials. |
| n8n temporary client intake queue | Existing n8n Data Table only if HyperLevel write gate remains blocked | `NeoWorx AIOS — n8n Client Intake Queue` | Existing n8n PostgreSQL/Data Table, inactive | **Design only:** 30-day post-outcome retention, encrypted backups and isolated recovery required before use; not a CRM and not a Google Sheets replacement. |
| Founder email notifications and approved applicant/client messages | Send only from the existing NeoWorx business sender; no mailbox read required | `NeoWorx AIOS — Business Email Sender` | Existing HyperLevel mail connector / inactive n8n email nodes | **Owner action before enablement:** confirm sender, recipient and send policy |
| Google Calendar consultation/interview scheduling | Create/update approved events in the designated calendar; no broad mailbox access | `NeoWorx AIOS — Google Calendar Scheduling` | Existing HyperLevel calendar connection / inactive n8n calendar nodes | **Owner action before enablement:** confirm calendar and approval policy |
| Groq assessment enhancement | Scoped text inference only; sanitized evidence, no identifiers or attachments | `NeoWorx AIOS — GroqCloud NTOS Assessment` | HyperLevel encrypted AI connection registry; `openai/gpt-oss-120b` | **Optional and inactive**; owner must confirm privacy, commercial terms, quota and private key setup |
| n8n MCP control bridge | Existing OAuth session scoped to workflow management | `NeoWorx AIOS / n8n control bridge` | n8n MCP OAuth / root-only n8n environment notes | **Configured**; rotate/revoke if owner or endpoint changes |
| n8n/PostgreSQL recovery | Existing encryption key, PostgreSQL password and Restic/rclone material | `NeoWorx AIOS / n8n / Backup recovery` | Root-only VPS files and MEGA repository `WALBERTS VENTURES/INFRASTRUCTURE/BACKUPS/n8n` | **Existing backup/recovery acceptance PASS**; isolated restores only |
| HyperLevel backup and monitoring | Existing Restic, MEGA/rclone and Healthchecks private files | `HyperLevel / MEGA Restic backup` and `HyperLevel / Healthchecks monitoring` | Root-only VPS files and scheduled services | **Existing and preserved**; UptimeRobot remains deferred |

## Queue design status

The n8n client intake queue contract is prepared in `docs/n8n-client-intake-queue.md`, with the provider-independent implementation in `server/services/client-intake-queue.ts`. It remains inactive and unprovisioned. The existing n8n service identity is the only required queue access; the dedicated Google Sheet is a secondary sink, not a CRM. Before use, approve the unique replay keys, independent sink state, lease/retry/dead-letter states, 30-day terminal retention, encrypted backup and isolated recovery acceptance.

## Recovery and rotation rules

1. Recover from KeePassXC only in the target provider or encrypted credential store; never paste a value into chat, source control, workflow JSON or a log.
2. Rotate the provider credential first, update the matching private KeePassXC entry, then update the encrypted runtime/n8n credential and run the smallest read-only or synthetic acceptance check.
3. Revoke the old value after the replacement is verified. Record only the date, scope and outcome here or in the private vault notes.
4. For OAuth, revoke the connection at the provider and n8n/HyperLevel, then re-authorize through the provider UI. Do not copy refresh tokens into this repository.
5. Restore n8n/PostgreSQL only into isolated volumes. Keep production volumes disconnected until health, schema and application checks pass.

## Current owner actions, in order

1. Provision the least-privilege HyperLevel client CRM API key privately and assign it to the inactive read-only preflight nodes.
2. Approve the one synthetic HyperLevel persistence/replay acceptance window; do not activate external communications.
3. Approve the n8n Data Table queue schema, 30-day terminal retention, isolated recovery window and independent private Sheets synchronization.
4. If external communications are to be enabled later, confirm the existing NeoWorx sender, founder notification recipient and Google Calendar target privately.
5. If AI enhancement is desired, confirm Groq privacy/commercial/quota terms and add the key privately under the exact KeePassXC title above; deterministic assessment remains the operational fallback.
6. Separately authorize the Node `v22.24.0` candidate build and release gates. This is independent of NTOS/client capture and remains the HyperLevel deployment gate.
