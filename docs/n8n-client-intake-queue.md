# n8n Client Intake Queue

Reviewed: 2026-12-13

Status: **design prepared; inactive and not provisioned**.

This queue is the durable handoff between the authenticated Tally client enquiry boundary, the primary HyperLevel CRM and the secondary Google Sheets register. It uses the existing n8n PostgreSQL-backed Data Table capability. It is not a CRM, does not replace HyperLevel, and must not be implemented inside the spreadsheet.

## Purpose and activation boundary

The queue prevents a genuine, authenticated client enquiry from being acknowledged and then lost while HyperLevel authentication, permissions or availability are being completed. The current client workflow remains capture-only; this document defines the next inactive persistence boundary. No CRM write, email, calendar action or Groq request is enabled by this design.

The queue may be activated only after:

1. the current form signature and mapping acceptance remains valid;
2. the queue table is created in the existing n8n PostgreSQL-backed store;
3. the existing n8n/PostgreSQL backup and isolated recovery path passes for the queue;
4. the HyperLevel read-only preflight and one owner-authorized synthetic write window pass; or the owner explicitly accepts queue-only operation while the CRM gate remains blocked.

## Record contract

Use one Data Table named `client_intake_queue` with an explicit schema version. Do not store the original request body, bearer tokens, signing secrets, CV files or unnecessary attachment content in the queue.

| Field | Rule |
| --- | --- |
| `queue_id` | Opaque generated identifier; never derived from personal data. |
| `schema_version` | Integer, initially `1`; increment for incompatible changes. |
| `form_id` | Verified Tally form ID `npXRKB`. |
| `tally_event_id` | Required unique replay key. |
| `submission_id` | Required unique submission key. |
| `raw_body_sha256` | Hash of the verified raw UTF-8 body for audit correlation; raw body is not retained. |
| `contact_duplicate_key` | Normalized email-based key used by the existing contact deduplication contract. |
| `enquiry_duplicate_key` | Stable key for this enquiry and form event; used before opportunity creation. |
| `normalized_payload_json` | Minimum consented mapped fields required for CRM reconciliation, including consent and source attribution when supplied. |
| `qualification_json` | Deterministic priority, matched services, recommendation, next action and human-review flags. |
| `status` | `pending`, `processing`, `retry`, `committed`, `rejected` or `dead_letter`. |
| `attempt_count` | Incremented for each claimed processing attempt. |
| `lease_until` | Short worker lease; expired leases are eligible for retry. |
| `next_attempt_at` | Retry schedule, with bounded exponential backoff. |
| `last_error_code` | Redacted stable code only; never raw provider response bodies or secrets. |
| `hyperlevel_contact_id` | Set only after the corresponding CRM record is verified. |
| `hyperlevel_company_id` | Set only after the corresponding CRM record is verified. |
| `hyperlevel_opportunity_id` | Set only after the corresponding CRM opportunity is verified. |
| `created_at`, `updated_at`, `committed_at` | UTC timestamps. |
| `retention_until` | Calculated from the terminal outcome and the approved retention policy. |

Unique constraints are required for `tally_event_id`, `submission_id` and `enquiry_duplicate_key`. A duplicate insert returns the existing queue identity and is treated as an idempotent replay, not as a second enquiry.

## Authenticated persistence flow

1. Receive the Tally POST with Raw Body enabled.
2. Calculate and compare HMAC-SHA256/Base64 over the original raw UTF-8 bytes. Reject missing, malformed or unequal signatures with HTTP 401.
3. Validate the verified form ID, event type and required submission identifiers before normalization.
4. Check `tally_event_id` and `submission_id`. A known key returns the existing processing state without another CRM action.
5. Normalize the approved mapped fields, calculate the duplicate keys and deterministic qualification result, and insert the queue record in one durable operation.
6. Return success only after the queue record is durably committed. If the queue store is unavailable, return a non-success response so Tally can retry; never acknowledge an event that was not persisted.
7. Keep the worker and all external communication branches inactive until their separate approval gates pass.

The secondary register is spreadsheet `1sY9eeUR_UivVJgwvupwlWLReiOMFHNdanrftBLjS-oM`, tab `Leads`. It is owner-only/private, contains no raw request body or secrets, and is never used to trigger email, calendar or other customer communication.

## Independent sink synchronization

The worker claims only `pending` or due `retry` rows with an atomic lease. It runs the HyperLevel and Sheets sinks independently. A completed sink is never repeated merely because the other sink failed. Both sink results are persisted in the queue before the row is marked `committed`.

The HyperLevel sink uses the one reusable n8n HyperLevel credential binding and the existing source adapter contract:

1. Read the contact by normalized email; reuse it when found.
2. Read or create the company using the existing domain behavior, only when the approved write scope permits it.
3. Read opportunities for the contact and compare the stable enquiry key before creating an opportunity. Because the current HyperLevel opportunity route has no native idempotency header, the queue key and read-before-create check are mandatory.
4. Persist each resulting HyperLevel ID back to the queue row before marking it `committed`.
5. Never send an acknowledgement, founder notification, follow-up or calendar invitation from this worker. Those remain founder-approved downstream workflows.

The Sheets sink uses the existing authorized Google connection, upserts on `submission_id` and retains the stable event/enquiry keys and sync status fields. It must never create a CRM opportunity, send a communication or become the source of truth. Its only allowed operations are the normalized lead snapshot, status updates, retry metadata and retention metadata defined by the register schema.

The worker may safely resume after a crash: existing IDs are reused, a leased row becomes eligible after `lease_until`, and the unique keys prevent duplicate contact, submission or enquiry creation. If a provider response is ambiguous, leave the row in `retry` and require reconciliation rather than guessing success.

## Failure, retry and dead-letter handling

- Transient timeout, 429, 5xx or unavailable credential: `retry`, bounded exponential backoff, maximum attempt count recorded.
- Validation or consent failure: `rejected`, with a redacted reason code and no CRM or communication side effect.
- Repeated unresolved failure: `dead_letter`, founder review required; do not delete automatically.
- Partial CRM success: retain all confirmed IDs, retry only the missing step, and re-run the read-before-create checks.
- Sheets-only failure: retain a successful HyperLevel state and retry only the Sheets sink after service restoration.
- HyperLevel-only failure: retain a successful Sheets state and retry only the HyperLevel sink after service restoration.
- Every processing transition records timestamps and a redacted error code. Logs contain queue IDs and status, not payloads, secrets or provider bodies.

Failure notification is a status event addressed to the existing founder operations channel only after the configured owner-approved notification credential is available. It contains queue ID, failed sink, attempt count and redacted error code; it does not contain email addresses, request bodies or attachments. No notification is sent by the current inactive design.

## Retention and recovery

The approved default is 30 days after `committed` or `rejected`. `pending`, `retry` and `dead_letter` records are retained until resolved or explicitly reviewed; no scheduled cleanup may remove an unresolved enquiry. A separate owner-approved cleanup job may purge terminal records only after `retention_until`, with a count and hash-based audit record.

The existing n8n PostgreSQL backup and encrypted Restic/MEGA repository remain the recovery source. Before activation:

1. Take a consistent n8n/PostgreSQL backup using the existing procedure.
2. Restore the backup into an isolated PostgreSQL volume and isolated n8n data volume; never attach restored volumes to production.
3. Verify table schema version, row counts, unique-key constraints, terminal-state counts and representative hash/key continuity without exposing payloads.
4. Reconcile one isolated `pending` and one `retry` record against mock HyperLevel and Sheets adapters. Verify that a restored row with one sink already `synced` calls only the failed sink. No production CRM request or Sheets write is allowed during recovery testing.
5. Record the recovery result and restore the normal scheduled backup/monitoring state.

The queue is not considered production-ready until backup age, repository integrity and isolated recovery evidence are recorded for the queue data.

## Security controls

- Tally HMAC verification precedes normalization and persistence.
- The HyperLevel token is stored only in the encrypted n8n credential; it is never a workflow parameter, log field or repository file.
- The queue stores a minimum approved payload and raw-body hash, not the raw request or attachments.
- Writes remain disabled until the explicit workflow guard and owner approval are present.
- All new workflows default inactive and unpublished; external communications remain separate and approval-gated.
- Queue access is limited to the n8n service identity and the existing PostgreSQL backup/recovery operators.

## Owner acceptance gates

1. Provision the private HyperLevel key under `NeoWorx AIOS — HyperLevel Client CRM API`.
2. Bind that one credential to every applicable HyperLevel HTTP Request node and run the inactive read-only preflight.
3. Approve queue creation, 30-day terminal retention and isolated recovery acceptance if CRM writes are not yet available.
4. Authorize one synthetic `.invalid` queue-to-CRM window covering persistence, exact replay, duplicate contact, partial failure and recovery.
5. Approve activation of the persistence worker separately from external communications.
6. Verify restricted spreadsheet access after any owner or connection change; the register must remain owner-only unless a separately approved emergency-access grant is recorded.
