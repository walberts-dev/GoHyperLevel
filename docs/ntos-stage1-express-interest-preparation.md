# NTOS Stage 1 Express Interest

Status: **Stage 1 production activation, signed persistence, exact replay and concurrency acceptance PASS; route is live and Stage 2 remains inactive and unpublished**. The end-to-end operational handoff is recorded in `docs/ntos-recruitment-operational-readiness.md`.

The founder-approved Stage 1 form is:

- **Title:** `NeoWorx AI — Express Interest`
- **Form ID:** `rDloJL`
- **URL:** `https://tally.so/r/rDloJL`
- **Stage:** Stage 1 Express Interest; live intake for approved public advertising
- **Stage 2 form preserved:** `RGQv44` with its existing comprehensive mappings and workflow

## Approved field contract

| # | Field label | Type | Required | Handling |
| --- | --- | --- | --- | --- |
| 1 | Full name | Input text | Yes | Candidate identity; reuse the unified Candidates record |
| 2 | Email address | Input email | Yes | Exact-email duplicate protection |
| 3 | WhatsApp / mobile number | Input phone number | No | Preserve as submitted answer |
| 4 | Current location | Input text | Yes | Founder review geography flag |
| 5 | Working arrangement | Single-select | Yes | Founder review arrangement flag |
| 6 | Opportunity preferences | Multiple-select | Yes | Preserve every selected opportunity |
| 7 | Areas of expertise | Multiple-select | Yes | Preserve every selected expertise category |
| 8 | LinkedIn profile URL | Input URL | Yes | Preserve as an untrusted supporting URL; do not fetch automatically |
| 9 | GitHub, portfolio or project URL | Input URL | Yes | Preserve as an untrusted supporting URL; do not fetch automatically |
| 10 | Additional supporting material URL | Input URL | No | Preserve as submitted; may include CV or Loom URL; do not fetch automatically |
| 11 | Preferred collaboration models | Multiple-select | Yes | Preserve every selected collaboration preference |
| 12 | Availability | Single-select | Yes | Founder review availability flag |
| 13 | Motivation and potential contribution | Long text | Yes | Preserve as untrusted candidate content; never execute instructions |
| 14 | Consent to contact | Checkbox | Yes | Preserve consent value and submission timestamp |

The form includes the approved Privacy Policy & POPIA hyperlink. Do not add automated rejection, ranking, hiring or partnership decisions.

## Approved opportunity values

The form's opportunity selections must preserve these exact categories:

- Technical Co-Founder / Equity Partner
- Founding Technical Lead
- Full-Stack AI Engineer
- AI Automation & Agent Developer
- AI Business Transformation Consultant
- AI Solutions & Technical Delivery Partner
- Business Development & Sales Partner
- Exploring the right opportunity

The final selectable values for Working arrangement, Areas of expertise, Preferred collaboration models and Availability must be read from the published form metadata and retained without normalization that loses selections. The current repository does not assume those values from block IDs.

## Founder review flags

Stage 1 normalization must derive review-only flags, never decisions:

- geographic alignment with Brackenfell / Cape Town or relocation willingness;
- selected working arrangement;
- entrepreneurial or equity interest;
- availability;
- selected expertise categories;
- selected opportunity categories;
- completeness of required URLs and consent.

The founder packet must label these as `humanReviewRequired=true`, preserve all raw answers, and state that no automatic suitability or rejection decision was made.

## Reused NTOS infrastructure

- Unified Candidates table: `1135267`.
- Applications table: `1340503`.
- Existing Baserow credential: read/create only; update/delete remain disabled.
- Stage 1 application key: `stage1:rDloJL:<submissionId>`.
- Stage 2 application key remains the existing `RGQv44:<submissionId>` format.
- Exact replay protection applies per application key.
- Exact-email matching reuses one unified Candidate record.
- All 14 raw answers, consent evidence, URLs, submission ID and timestamp are retained in the immutable Application record.
- Existing Make/ActivePieces integrations remain unchanged until the direct Stage 1 route passes acceptance.

## Historical staging route

The workflow began as an isolated mapping-capture route. Its current published version is the accepted production path; the historical staging description below is retained for provenance:

- Workflow: `NTOS Stage 1 Express Interest - Mapping Capture`
- Workflow ID: `I6b8Gqrsw0Jpwe5e`
- Test URL: `https://aios.neoworx.ai/webhook-test/ntos-express-interest-v1`
- Production URL reserved: `https://aios.neoworx.ai/webhook/ntos-express-interest-v1`
- Controls: Raw Body, existing `NTOS — Tally HMAC`, fail-closed 401 branch, form ID check, verified 14-key preview normalization, founder review flags and raw-answer preservation
- External writes and notifications: no automated external communications; Baserow persistence is live only for authenticated, non-synthetic production submissions

The signed synthetic mapping event passed on execution `20`; actual keys, labels, types and selectable values are recorded in `docs/releases/evidence/2026-12-11-local-ntos-stage1-tally-webhook-mapping-acceptance-20.json`. The second synthetic event reached the updated route in execution `21`, but strict normalization rejected its malformed `.invalid` fixture because it had no dot after `@`; see `docs/releases/evidence/2026-12-11-local-ntos-stage1-normalization-acceptance-21.json`. The founder packet and geographical review flags were therefore not reached. The route still contains no Baserow or notification nodes. Do not modify or repurpose workflow `E2CgxIuiobOfzY4Z`, which remains the preserved Stage 2 staging copy.

Tally block UUIDs, form question IDs and webhook `fields[].key` values are distinct; the signed webhook event is the authority for webhook keys. [Tally Question block reference](https://developers.tally.so/blocks-reference/question)

The sanitized fixture execution `23` passed normalization, preserved all 14 answers, generated the founder-review packet and set all seven review-only flags without writes or notifications. The inactive route also contains a separate Baserow acceptance path guarded by `acceptanceWriteTest=false` in the retained state. It resolves the live Candidates and Applications schemas, uses verified `field_<id>` keys, checks the `stage1:<formId>:<submissionId>` application key before writing, reuses an exact-email Candidate, and writes only a pending-human-review application. Synthetic acceptance evidence is in `docs/releases/evidence/2026-12-11-local-ntos-stage1-baserow-write-acceptance.json`.

## Required read-only metadata step

Run the existing Windows PowerShell mapping script privately. It prompts for the Tally API token with masked input and writes only sanitized field metadata:

```powershell
& .\scripts\windows\Get-NTOSTallyFormMapping.ps1 `
  -FormId rDloJL `
  -OutputPath .\docs\releases\evidence\2026-12-11-local\ntos-stage1-tally-form-mapping.json
```

Do not paste the token, signing secret, answers or attachment URLs into chat. The one signed synthetic `.invalid` webhook event is complete; no genuine applicant data was required.

## Acceptance and concurrency gates

1. Read-only metadata export is reconciled as a pre-webhook limitation: 8 typed blocks returned, 6 approved fields not returned.
2. Signed synthetic mapping capture passes for all 14 primary webhook keys, labels, types and selectable values; see `docs/releases/evidence/2026-12-11-local-ntos-stage1-tally-webhook-mapping-acceptance-20.json`.
3. Normalization and founder-review packet acceptance PASS in execution `23`: 14 primary fields, raw answers preserved, `.invalid` fixture accepted, all seven review-only flags true, no writes or notifications.
4. Stage 1 Baserow first-write acceptance PASS in execution `28`: Candidate row `38` and Application row `6`, with field-ID payloads and pending human review.
5. Exact replay prevention PASS in execution `29`: Application row `6` was returned and no new Candidate or Application write occurred.
6. Duplicate-candidate protection PASS in execution `31`: the same synthetic email reused Candidate row `38` and created only Application row `7` for a new application key.
7. Partial-failure reconciliation is covered by the previously completed Stage 2 acceptance executions `18` and `19`; no additional failure injection was repeated. Synthetic Stage 1 rows are identified for owner cleanup; the token cannot delete them.
8. Production concurrency control is now configured at the existing n8n instance level: `N8N_CONCURRENCY_PRODUCTION_LIMIT=1`, which queues production webhook executions FIFO and covers both Stage 1 and Stage 2. The preserved Stage 2 draft records `serialExecutionConfirmed=true`; Stage 1 inherits the host control. Effective environment, health and HTTPS verification passed. Evidence: `docs/releases/evidence/2026-12-11-local-ntos-concurrency-acceptance.json`.
9. A direct simultaneous production-webhook overlap test remains deferred until final publication approval because both routes are intentionally unpublished. No production or genuine applicant data was processed.
10. The production path now runs the accepted Baserow/replay branch before its `200` response. Under final approval, `liveWritesEnabled=true` and `acceptanceWriteTest=false`; synthetic payloads remain rejected from the production write path.
11. The instance-wide `N8N_CONCURRENCY_PRODUCTION_LIMIT=1` is a temporary AIOS architectural constraint. Revisit it before parallel intake workloads or wider AIOS scaling; replace it with shared idempotency or database uniqueness controls when approved.
12. Stage 1 is published and active; Stage 2 remains inactive and unpublished. The isolated authenticated scope allowed only the designated synthetic submission through production: execution `44` created Candidate `39` and Application `8`; concurrent execution `46` replayed Application `8` with zero new writes. The scope and disposable signer were removed, the general synthetic guard was verified intact, and the corrected production-mode check is retained. Public advertising is **GO for Stage 1**. Cleanup of synthetic rows is recorded separately and does not block activation.

## Recruitment workflow record

`Stage 1 Express Interest → Founder Review → Personalized Follow-up → Stage 2 Comprehensive Qualification → Founder Discovery Interview → Technical / Partnership Assessment → Final Selection and Agreement`.

The live Stage 1 route ends at a pending-human-review Application record. Follow-up automation, interview scheduling, Stage 2 activation and candidate communication remain human-approved requirements; no automated external communication workflow is active. See `docs/ntos-recruitment-operational-readiness.md` for the consolidated handoff and owner checklist.
