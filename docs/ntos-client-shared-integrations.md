# Shared NTOS and Client Integrations

Reviewed: 2026-12-13

This document records the reusable offline integration boundary for NTOS and NeoWorx client acquisition. It does not change the live Stage 1 intake, publish Stage 2, send messages or create calendar events.

## Reused components

- `server/services/ntos-assessment.ts` sanitizes candidate evidence before any optional provider call, applies the deterministic role-specific fallback, validates any provider result and preserves human-only decisions.
- `server/services/client-acquisition.ts` normalizes client enquiries, qualifies Hot/Warm/Nurture leads, preserves review flags and creates draft-only communications with stable idempotency keys.
- `server/services/client-persistence.ts` is the shared guarded sink boundary. It fails closed while writes are disabled, checks replay before duplicate contacts and returns a reconciliation key after an append failure.
- `server/services/email-providers.ts` is the existing provider-neutral mail transport. NTOS and client messages must enter it only after an explicit founder approval transition.
- `server/services/calendar-providers.ts` is the existing Google/Microsoft calendar abstraction. Stable event IDs and provider transactions prevent duplicate interview or consultation events across retries.
- `server/services/ai-compat.ts` and the encrypted AI connection registry provide the provider-neutral LLM boundary. Groq `openai/gpt-oss-120b` remains optional; no key, paid billing or external applicant-data call is configured.

## Workflow policy

1. Stage 1 remains live and unchanged.
2. Stage 2, assessment writes, client CRM writes, external email, reminders and calendar creation remain inactive until their separate owner gates are approved.
3. All new workflow branches default to inactive, draft-only and no-send. A human approval status is required before a message, invitation, rejection, onboarding message or calendar event can leave the system.
4. Candidate and client content is untrusted data. LLM output is an assessment draft only; it cannot select, reject, rank for automatic action or infer protected characteristics.
5. Communication history uses `applicationKey:eventType:templateVersion` or the equivalent client enquiry key. A retry reuses the same key and must not create a second send.
6. Calendar retries reuse the stable event key and must not create a second event. Reschedules and cancellations remain explicit founder actions.

## Current test boundary

The NTOS deterministic assessment/fallback and client qualification/persistence boundary have synthetic unit coverage in `tests/ntos-assessment.test.ts` and `tests/client-acquisition.test.ts`. The Windows host cannot execute the suite because Node/npm and a reachable Docker engine are unavailable; no runtime pass is claimed here. The existing n8n dry-run evidence remains the source of truth for the inactive workflow preview.

## Remaining integration gates

- Select or approve a dedicated Google Sheets client lead target; the authenticated master portfolio register was inspected read-only and was not reused for lead rows.
- Privately confirm the existing business sender and founder recipient before enabling notifications.
- Privately confirm the designated Google Calendar and approval policy before enabling scheduling.
- If optional Groq enhancement is approved, add the scoped credential privately and record privacy, commercial-use and quota approval; deterministic fallback must remain enabled.
- Grant only the minimum Baserow update permissions required for approved assessment/communication status fields, if those fields are selected. Do not broaden the existing NTOS Stage 1 token.
