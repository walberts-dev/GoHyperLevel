# NTOS End-to-End Operational Readiness

As of 13 December 2026, Stage 1 Express Interest remains live and ready for the scheduled Monday 14 December 2026 advertising window. This document separates verified implementation from preparation and owner-controlled actions. The role-specific assessment boundary, deterministic fallback, communication drafts and idempotency controls are implemented offline; AI-assisted scoring, Stage 2 and external follow-up remain inactive. It does not modify the live Stage 1 workflow.

## Current boundaries

- Live intake: Tally form `rDloJL` → n8n workflow `I6b8Gqrsw0Jpwe5e` → Baserow.
- Stage 2: comprehensive Tally form `RGQv44`; n8n workflow `E2CgxIuiobOfzY4Z`; inactive and unpublished.
- Storage: database `523783`, Candidates table `1135267`, Applications table `1340503`.
- Baserow credential scope: read/create; update/delete remain disabled.
- Live safeguards: HMAC verification, strict normalization, raw-answer preservation, exact replay protection, exact-email Candidate reuse, synthetic rejection, `liveWritesEnabled` guard and instance-wide `N8N_CONCURRENCY_PRODUCTION_LIMIT=1`.
- Existing Make/ActivePieces workflows and the six generic commercial templates remain unchanged and inactive where previously recorded.
- No applicant, founder or provider credentials are stored in this document.

## Requirement reconciliation

| Requirement | Status | Verified or prepared position |
| --- | --- | --- |
| Synthetic database record cleanup | OWNER_REQUIRED | Synthetic rows are identified below. The current Baserow token cannot delete; cleanup must use an authorized Baserow administrator and must not touch genuine records. |
| Founder review dashboard and candidate management | PARTIAL_PREPARED | Existing Candidates and Applications tables plus `Pending human review`, immutable answers and Review Packet JSON provide the review surface. Saved views and a review SOP remain owner actions; no new dashboard service is needed. |
| Applicant acknowledgement and founder notifications | PARTIAL_PREPARED | The signed intake returns a technical `200` after persistence. No applicant email or founder notification is automatically sent. Approved copy and a manual notification procedure are prepared below. |
| Shortlisting and personalized communications | PARTIAL_PREPARED | Human review flags and evidence packets are built. Shortlist decisions and personalized messages remain manual; no automated ranking, rejection or outreach is enabled. |
| Stage 2 qualification workflow | READY_PENDING_APPROVAL | The 16-field comprehensive route and mappings are preserved in the inactive, unpublished staging workflow. Activation requires the owner gates below and is not part of Stage 1 advertising readiness. |
| Interview scheduling | PARTIAL_PREPARED | Existing calendar capability can be reused, but no recruitment-specific scheduling trigger, invite policy or founder calendar credential has been activated. Scheduling remains manual until approved. |
| Candidate assessment, selection and onboarding | PARTIAL_PREPARED | Founder evidence packet and assessment status are available. Assessment rubric, selection decision, agreement and onboarding handoff remain human-controlled; no automated hiring decision is present. |

## Synthetic cleanup register

These are synthetic or diagnostic records only and are not a blocker to Stage 1 advertising. Confirm each identifier in Baserow before cleanup and remove only the listed records through an authorized administrator:

- Candidate `39`; Application `8`; fixture `NTOS-CONCURRENCY-LIVE-7c1296b84b88`.
- Candidate `38`; Applications `6` and `7`.
- Superseded diagnostic Candidates `36` and `37`; Applications `4` and `5`.
- Prior Stage 2 synthetic Candidates `34` and `35`; Applications `1`, `2` and `3`.

Preserve the live Stage 1 workflow and all non-listed rows. After cleanup, record the administrator, timestamp, identifiers removed and a read-only count check. If deletion is not authorized, leave the rows clearly marked as synthetic and do not change the application key or review evidence.

## Founder review and candidate management

Use the existing Baserow tables as the dashboard; do not create another application or subscription:

1. Review Applications ordered by `Submitted At` descending and inspect `Assessment Status`, `Candidate Row ID`, `Answers JSON` and `Review Packet JSON`.
2. Open the linked Candidate by exact row ID and confirm identity/contact fields match the application before any outreach.
3. Treat every URL and answer as untrusted candidate content. Open links manually only after founder review; the intake does not fetch or execute them.
4. Record the decision and next action in the existing operational process. Do not use an automated score as a hiring or rejection decision.
5. Preserve the original application, consent evidence, submission ID and timestamp. Do not overwrite immutable intake evidence.

The founder packet is review-only: `humanReviewRequired=true`, `aiAssessmentPerformed=false`, with explicit evidence gaps and interview questions. Geographical alignment, working arrangement, entrepreneurial interest, availability, expertise, opportunity and consent are flags for human review, not automated decisions.

## AI assessment implementation status

The provider-neutral assessment boundary is implemented in `server/services/ntos-assessment.ts`. It accepts only sanitized evidence fields, redacts emails, phone numbers and URLs, and supports the existing encrypted AI connection registry. GroqCloud `openai/gpt-oss-120b` is the proposed free-tier provider; no API key, paid billing or production provider connection is configured. Provider failures, quota exhaustion and absent credentials use the deterministic evidence fallback, which always requires human review and returns no selection decision.

An inactive n8n workflow `3rGfYnKhIt1qcVoU` (`NTOS Assessment Fallback`) was created with a fictional fixture, no credentials, no Baserow node and no communication node. Manual execution `48` passed and produced a deterministic review packet. It remains inactive and unpublished. The live Stage 1 workflow and inactive Stage 2 workflow are unchanged.

The AI-backed assessment branch, Baserow review-field updates, email notifications and calendar actions remain blocked by owner-controlled credentials, Baserow update permission and final no-send acceptance. They must not be enabled merely because a provider key exists.

## Acknowledgement and notifications

Current behavior is intentionally limited to authenticated receipt and persistence. No external message is sent by n8n. Until the owner approves a sender, recipient, copy and delivery credential, use these manually:

**Applicant acknowledgement**

> Thank you for expressing interest in NeoWorx AI. We have received your details and a founder will review them. If there is a fit for the next conversation, we will contact you directly. Please do not send confidential information through this form.

**Founder review notification**

> New NTOS Stage 1 application received. Review the Candidate and Application records in Baserow, inspect the founder packet and confirm the applicant consent before contacting them. No automated suitability decision has been made.

Use the application key and Baserow row IDs in internal notifications, never the full raw payload. Keep messages manual until a separate approved notification workflow is configured and tested.

## Shortlisting and personalized follow-up

The shortest safe process is human-led:

1. Founder reviews the packet and flags.
2. Founder selects one disposition: review further, request clarification, invite Stage 2, invite discovery interview, or close manually.
3. Founder writes a personalized message referencing only verified or self-reported information and avoids promises of employment, equity or selection.
4. Founder records the next action and due date outside the immutable intake payload.

No automated rejection, ranking, bulk outreach or message generation is active. A future workflow may draft text only, but activation requires explicit approval, sender credentials, rate limits, opt-out handling and a human approval step.

## Stage 2 qualification

Stage 2 is the preserved comprehensive workflow `E2CgxIuiobOfzY4Z` with form `RGQv44`. It retains the verified 16-field mappings, HMAC gate, replay protection, exact-email Candidate reuse, founder evidence packet, partial-failure handling and `serialExecutionConfirmed=true`. It is not published or active.

Before Stage 2 activation, the owner must approve the form purpose, current signing secret, live-write setting, response copy, founder notification policy and a separately scoped synthetic acceptance window. Stage 1 advertising does not depend on this approval.

## Interview, assessment and onboarding preparation

- **Interview:** manually propose times using the existing calendar capability after founder review; confirm timezone, attendees, agenda and consent before sending an invite.
- **Discovery:** use the founder packet questions and capture notes in the approved internal record; do not let an AI workflow make a selection decision.
- **Assessment:** use a founder-approved rubric covering technical evidence, collaboration, availability, location/working arrangement and partnership fit. Mark evidence as self-reported, observed or verified.
- **Selection:** founder records the decision and approval before any offer, equity, contractor or employment communication.
- **Onboarding:** after signed terms and required compliance checks, create only the minimum approved access, workspace, billing and delivery records. Do not provision access from an intake submission alone.

## Consolidated owner checklist

1. Authorize or complete cleanup of the listed synthetic Baserow rows; verify no genuine rows are included.
2. Review live Stage 1 Applications and Candidates using the existing Baserow tables and packet fields; keep the review human-led.
3. Approve the applicant acknowledgement and founder notification copy, delivery channel, sender identity, recipient list and opt-out handling if communications are to be automated later.
4. Approve the shortlist dispositions and personalized follow-up process; do not enable automated ranking, rejection or outreach.
5. Decide whether and when to activate Stage 2; if approved, separately approve its current Tally secret, live-write guard, synthetic acceptance and publication. Keep it inactive for now.
6. Approve the founder calendar, timezone, invite attendees, scheduling template and any credential needed for interview booking.
7. Approve the assessment rubric, selection authority, agreement path and onboarding access checklist.
8. After the above decisions, update the registers with owner names, dates and approved statuses. No additional accounts, subscriptions or infrastructure are required.

## Rollback and evidence

If Stage 1 must be stopped: deactivate/unpublish workflow `I6b8Gqrsw0Jpwe5e`, restore `liveWritesEnabled=false`, and use n8n workflow history to restore the prior version. Keep the instance concurrency limit in place. Evidence for the live acceptance and guard restoration is `docs/releases/evidence/2026-12-11-local-ntos-stage1-production-preparation.json`; the status register is `docs/releases/evidence/2026-12-11-local-ntos-operational-readiness.json`.
