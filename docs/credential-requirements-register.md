# NeoWorx credential requirements register

Last reviewed: 2026-12-13

This register contains names, scope and recovery locations only. It never contains secret values, tokens, OAuth codes or signing material.

| Service / purpose | Minimum permission | KeePassXC entry title | Configuration location | Status / owner action |
| --- | --- | --- | --- | --- |
| Tally client webhook signing | Verify the dedicated `npXRKB` webhook signature only | `NeoWorx AI — Tally Client Enquiry HMAC` | n8n credential `vCtpzfGi2zll09mW`; client capture workflow `KNI64MAvT2CG1Zpm` | **Configured and verified**; do not reuse NTOS secret |
| Tally NTOS webhooks | Verify existing NTOS Stage 1/Stage 2 webhook signatures | `NTOS — Tally HMAC` | Existing NTOS n8n workflows | **Existing and preserved**; do not rotate during client work |
| Baserow NTOS persistence | Read and Create on Candidates `1135267` and Applications `1340503`; no Update/Delete | Existing private Baserow production entry | NTOS n8n workflows | **Verified previously**; no new token required |
| Google Sheets interim client CRM | Read/write rows in the founder-approved existing lead register only | `NeoWorx AIOS — Google Sheets Client Lead Register` | Existing HyperLevel Sheets connector or an inactive n8n node | **Owner action:** no dedicated lead register was found. The authenticated connection can read the existing `WALBERTS VENTURES — Master Portfolio & AIOS Control Register` (`17b-mTfTF2FGGoDjJiPHwNeyTlyCp-4aQc2xGx6f-wPw`), whose verified tabs are `START HERE`, `Portfolio`, `Backlog`, `Decisions`, `Dashboard PRD` and `Prompt Catalog`; do not use it for client leads or create a duplicate without owner selection. |
| Founder email notifications and approved applicant/client messages | Send only from the existing NeoWorx business sender; no mailbox read required | `NeoWorx AIOS — Business Email Sender` | Existing HyperLevel mail connector / inactive n8n email nodes | **Owner action before enablement:** confirm sender, recipient and send policy |
| Google Calendar consultation/interview scheduling | Create/update approved events in the designated calendar; no broad mailbox access | `NeoWorx AIOS — Google Calendar Scheduling` | Existing HyperLevel calendar connection / inactive n8n calendar nodes | **Owner action before enablement:** confirm calendar and approval policy |
| Groq assessment enhancement | Scoped text inference only; sanitized evidence, no identifiers or attachments | `NeoWorx AIOS — GroqCloud NTOS Assessment` | HyperLevel encrypted AI connection registry; `openai/gpt-oss-120b` | **Optional and inactive**; owner must confirm privacy, commercial terms, quota and private key setup |
| n8n MCP control bridge | Existing OAuth session scoped to workflow management | `NeoWorx AIOS / n8n control bridge` | n8n MCP OAuth / root-only n8n environment notes | **Configured**; rotate/revoke if owner or endpoint changes |
| n8n/PostgreSQL recovery | Existing encryption key, PostgreSQL password and Restic/rclone material | `NeoWorx AIOS / n8n / Backup recovery` | Root-only VPS files and MEGA repository `WALBERTS VENTURES/INFRASTRUCTURE/BACKUPS/n8n` | **Existing backup/recovery acceptance PASS**; isolated restores only |
| HyperLevel backup and monitoring | Existing Restic, MEGA/rclone and Healthchecks private files | `HyperLevel / MEGA Restic backup` and `HyperLevel / Healthchecks monitoring` | Root-only VPS files and scheduled services | **Existing and preserved**; UptimeRobot remains deferred |

## Recovery and rotation rules

1. Recover from KeePassXC only in the target provider or encrypted credential store; never paste a value into chat, source control, workflow JSON or a log.
2. Rotate the provider credential first, update the matching private KeePassXC entry, then update the encrypted runtime/n8n credential and run the smallest read-only or synthetic acceptance check.
3. Revoke the old value after the replacement is verified. Record only the date, scope and outcome here or in the private vault notes.
4. For OAuth, revoke the connection at the provider and n8n/HyperLevel, then re-authorize through the provider UI. Do not copy refresh tokens into this repository.
5. Restore n8n/PostgreSQL only into isolated volumes. Keep production volumes disconnected until health, schema and application checks pass.

## Current owner actions, in order

1. Approve the existing Google Sheets lead register and least-privilege connection for an inactive client-persistence workflow.
2. If external communications are to be enabled later, confirm the existing NeoWorx sender, founder notification recipient and Google Calendar target privately.
3. If AI enhancement is desired, confirm Groq privacy/commercial/quota terms and add the key privately under the exact KeePassXC title above; deterministic assessment remains the operational fallback.
4. Separately authorize the Node `v22.24.0` candidate build and release gates. This is independent of NTOS/client capture and remains the HyperLevel deployment gate.
