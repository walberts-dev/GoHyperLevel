# HyperLevel Client CRM Integration

Reviewed: 2026-12-13

HyperLevel remains the primary NeoWorx client CRM. Google Sheets is a secondary synchronized lead register for redundancy, reporting and emergency access only; it is not a competing CRM and never triggers customer communications.

## Verified source contract

- API base: `https://app.neoworx.ai/api`.
- Authentication: `Authorization: Bearer <location-bound API key>`, with the token held only in the encrypted n8n credential or runtime memory.
- Read routes: `/pipelines`, `/contacts`, `/companies` and `/opportunities`.
- Write routes: `/contacts`, `/companies`, `/opportunities` and opportunity updates.
- Contact deduplication is by normalized email; company deduplication is by domain. Opportunity creation has no native idempotency header in the current source contract, so the queue must check existing contact opportunities and retain a stable enquiry key before creating one.
- Permissions are area-scoped: contacts for contacts/companies and opportunities for pipelines/opportunities. Read-only keys must never be used for writes.

The reusable source adapter is `server/services/hyperlevel-client.ts`. It requires HTTPS, rejects credential-bearing URLs, never logs the bearer token, uses `redirect: 'error'`, and fails closed unless `writesEnabled=true`.

## n8n preparation

The separate workflow `NeoWorx Client HyperLevel Read-Only Preflight` (`mokpjYu6UCWfRVQK`) is inactive and unpublished. It contains a manual trigger, writes-disabled configuration, and four GET probes using the synthetic marker `__n8n_hyperlevel_preflight__`. It has no credentials attached and has not been executed.

The reusable binding is one n8n credential named `NeoWorx AIOS — HyperLevel Client CRM API`, key `httpBearerAuth`, applied to all four HTTP Request nodes: pipelines, synthetic contact lookup, synthetic company lookup and opportunities. n8n requires the credential ID before it will apply a binding; the MCP update was intentionally refused without that ID, so no placeholder or duplicate credential was created. Tomorrow's single assignment action can bind the same credential to all four nodes in one workflow edit, followed by read-only probes. Do not execute or publish the workflow before that assignment and scope review.

## Durable queue decision

The approved design is an inactive n8n Data Table backed by the existing n8n PostgreSQL instance. It is a durable handoff, not a second CRM, and it is the only temporary buffer permitted while HyperLevel writes are blocked. It stores the normalized consented minimum, raw event hash, stable duplicate keys, processing state, retry metadata and resulting HyperLevel IDs; it does not store the raw body, secrets or unnecessary attachments. The exact schema, authenticated insert sequence, lease/retry state machine, 30-day terminal retention, backup and isolated recovery procedure are in [the n8n client intake queue design](n8n-client-intake-queue.md).

If the HyperLevel write gate remains blocked after capture authentication, use an n8n Data Table backed by the existing n8n PostgreSQL instance as a temporary intake queue—not as a second CRM. Store only the normalized, consented minimum, the raw event hash, stable duplicate keys, processing state, retry metadata and resulting HyperLevel IDs. Keep a 30-day post-outcome retention rule, encrypt through the existing n8n data/backup controls, and keep the queue workflow inactive until the owner approves the retention and recovery test.

Do not use Google Sheets as the queue: the durable queue remains PostgreSQL-backed n8n Data Table storage. The dedicated private secondary register is `1sY9eeUR_UivVJgwvupwlWLReiOMFHNdanrftBLjS-oM`, tab `Leads`, and receives synchronized lead snapshots only after queue insertion. The existing master portfolio register remains reserved for portfolio oversight.

## Secondary register synchronization

The dedicated `Leads` sheet has a minimal 27-column schema covering stable submission/event keys, normalized consented lead fields, deterministic qualification, HyperLevel IDs, independent `hyperlevel_sync_status` and `sheets_sync_status`, retry/error timestamps and `retention_until`. It was created through the existing authorized Google connection and verified as owner-only/private. No real client rows were written.

The queue worker treats HyperLevel and Sheets as independent sinks. A successful HyperLevel write does not suppress the Sheets write, and a Sheets outage does not create a second HyperLevel attempt. Each sink is retried independently using the same stable submission and enquiry identifiers. The queue is marked `committed` only after both sinks report success; partial success preserves the completed sink status and retries only the failed sink. No sink node sends email, calendar events or applicant/client communications.

## Activation gates

1. Provision a location-bound HyperLevel API key in KeePassXC with read access for initial probes and the minimum write scope for approved client persistence.
2. Assign it privately to the four preflight HTTP nodes and run the read-only probes.
3. Confirm identity/location, `contacts` and `opportunities` permissions, HTTPS, expected response shapes and zero synthetic matches.
4. If the queue is activated before CRM writes, run one owner-authorized queue acceptance window and verify that a real enquiry is durably persisted before a success response. Use an `.invalid` email and an unmistakable synthetic marker.
5. Run one owner-authorized synthetic HyperLevel write window: contact, company, opportunity, exact replay, duplicate contact and partial-failure retry. Use an `.invalid` email and an unmistakable synthetic marker.
6. Verify persistence in the queue and, when enabled, HyperLevel audit/event records, rollback/cleanup identifiers and no communication side effects.
7. Only then prepare the inactive write branch. Production activation and external communications still require separate approval.

## Credential record

KeePassXC title: `NeoWorx AIOS — HyperLevel Client CRM API`.

Required notes: location/sub-account identifier, scope, creation date, n8n credential assignment, last read-only probe, last synthetic write acceptance, rotation procedure and revocation procedure. Never record the token in this repository, a workflow expression, execution data or chat.
