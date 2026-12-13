# NTOS Final Completion Plan

As of 11 December 2026, Stage 1 production intake is live and public advertising remains technically **GO** for Monday 14 December 2026. Full NTOS end-to-end completion is **NO-GO until the mandatory human-gated scoring, review, communication and scheduling controls in this document are approved and configured**. This plan does not modify the live Stage 1 workflow, publish Stage 2 or send external communications.

## Reuse audit

- Live Stage 1 workflow `I6b8Gqrsw0Jpwe5e` already verifies Tally HMAC, normalizes 14 fields, preserves raw answers, creates or reuses Candidates, writes Applications, prevents exact replays and emits the founder-review packet. Do not add scoring or messages to this live path before approval.
- Stage 2 workflow `E2CgxIuiobOfzY4Z` is inactive and unpublished. Its existing `Normalise Tally answers` node maps the verified 16 fields, and `Prepare founder evidence packet` already provides evidence, interview questions, `humanReviewRequired=true`, `aiAssessmentPerformed=false` and explicit no-decision limitations.
- Existing Baserow fields are `Application Key`, `Candidate Row ID`, `Submitted At`, `Answers JSON`, `Review Packet JSON` and `Assessment Status` on Applications, plus `Full Name` and `Email Address` on Candidates. The current credential is read/create only; update/delete are disabled.
- Existing Baserow views were not verified in the available repository or n8n assets. Prepare views on the existing Applications table rather than adding a dashboard service.
- The inactive `NTOS: Synthetic applicant to Baserow` workflow (`oGEizJRVRBDPmeO6`) is not production-ready: it uses a placeholder table ID, an unconfigured Baserow node and a simplistic `years_experience >= 3` score. It is retained as historical evidence, not reused as the NTOS scorer.
- Other NTOS workflows found by the audit are inactive. No existing NTOS email, notification or interview workflow is active.

## Mandatory scoring implementation

The scoring branch must consume the existing normalized answers and write its result into `Review Packet JSON`. It must never change `Assessment Status` without a founder-approved action. AI may extract evidence and propose ratings; a deterministic validator computes the weighted total and records confidence, evidence references and missing information.

### Stage 1 preliminary score

Use the selected opportunity categories to choose one or more role profiles. Score each dimension from 0–5 only when supported by a submitted answer; otherwise record `not_evidenced`, not zero. The total is a preliminary evidence signal from 0–100 and is never a hiring recommendation.

| Role profile | Weights |
| --- | --- |
| Technical co-founder / founding technical lead | Delivery evidence 25; role-specific technical evidence 20; ownership and entrepreneurial contribution 25; problem solving and learning 15; collaboration 15 |
| Full-stack AI engineer / automation and agent developer | Delivery evidence 30; AI and technical evidence 30; problem solving 15; collaboration 15; availability/capacity 10 |
| Transformation consultant / technical delivery partner | Relevant delivery evidence 25; client/problem evidence 25; role-specific expertise 20; collaboration and communication 20; availability/capacity 10 |
| Business development / sales partner | Relevant commercial evidence 25; customer/problem understanding 25; communication and collaboration 20; ownership 15; availability/capacity 15 |

Location, working arrangement, relocation willingness, availability and consent are separately displayed review flags. Geography is an operational alignment requirement for founding roles, not a proxy for suitability and not an automatic rejection criterion. Protected characteristics, age, gender, race, disability, nationality, photographs, salary preference and inferred personality must not be scored.

The Stage 1 summary must include: `preliminaryScore`, `roleProfiles`, per-dimension ratings, `evidenceRefs` using question keys, `confidence`, `strengths`, `informationGaps`, `suggestedInterviewQuestions`, `reviewFlags`, `humanReviewRequired=true`, `aiAssessmentPerformed=true|false`, model/version if AI is used, and `decision=null`.

### Stage 2 comprehensive assessment

Reuse the existing 16-field normalizer and founder packet. The founder-approved assessment rubric is:

- Relevant delivery and personal contribution: 25.
- Role-specific technical, AI, skills and tools evidence: 25.
- Problem solving and decision quality: 15.
- Leadership, collaboration and communication: 15.
- Learning speed and adaptability: 10.
- Availability and realistic working commitment: 10.

Meeting location, work authorization, consent and other operational constraints remain explicit gates or review flags, not merit scores. The packet must preserve both self-reported evidence and the reviewer’s verification state (`self_reported`, `observed`, `verified`, `not_verified`). Missing evidence produces a follow-up question, never an automatic negative decision.

## Founder review dashboard

Use the existing Applications table and create saved views only after the owner confirms the current Baserow schema:

1. **NTOS — New review:** Stage 1/2 application key prefix, `Assessment Status = Pending human review`, newest `Submitted At` first.
2. **NTOS — Needs information:** `Assessment Status = Needs information`, oldest `Next Action At` first once that field exists.
3. **NTOS — Stage 2 invitation queue:** `Assessment Status = Invite Stage 2`, consent confirmed, no invitation key recorded.
4. **NTOS — Interview queue:** `Assessment Status = Interview approved` or `Interview scheduled`, next action ordered by date.
5. **NTOS — Onboarding approvals:** `Assessment Status = Selection approved` or `Onboarding approved`.

The current status value `Pending human review` is verified. The other values are proposed controlled vocabulary and must be approved before use. The dashboard must display Candidate Row ID, Application Key, Submitted At, assessment summary, strengths, information gaps, review flags, next action and communication delivery status. It must not display or sort on protected characteristics.

## Communications and idempotency

All communications remain drafts until the owner approves the sender, recipients, copy and delivery policy. Personalization may use the candidate’s submitted name, selected opportunity, relevant evidence and next step; it must not claim selection or infer suitability.

- Applicant acknowledgement: confirm receipt, human review and expected next step; do not promise a response time or outcome.
- Founder notification: include Application Key, Candidate Row ID, score summary, strengths, gaps, flags and a link to the existing Baserow record; never include full raw answers in a notification.
- Stage 2 invitation: send only after `Assessment Status` is changed by a founder to `Invite Stage 2` and consent is present.
- Incomplete reminder: the current submission-only Tally webhook cannot detect an abandoned form. This requires a verified Tally partial-submission capability or an explicitly consented email-capture step; do not infer abandonment or send reminders from absence of a webhook.
- Interview invitation/reminder: create only after founder approval and use the existing calendar capability; preserve reschedule/cancellation links and timezone.
- Rejection and onboarding: founder-approved templates only; no automated rejection or offer/selection language.

Use one immutable dedupe key per event: `applicationKey:eventType:templateVersion`. Before sending, check the communication history; after a provider response, append `{key, channel, templateVersion, requestedAt, deliveredAt, providerId, status}`. Retries may reuse the same key but must not send a second message. A provider idempotency key is required where supported.

### Communication approval pack

These are the proposed English templates. They are drafts until the founder approves sender, recipients, timing and wording. `{{...}}` values come only from the normalized application or founder-entered review fields.

**Applicant acknowledgement — `applicant_ack_v1`**

Subject: `Thank you for your interest in NeoWorx AI`

> Hi {{fullName}},
>
> Thank you for expressing interest in {{opportunityLabel}} with NeoWorx AI. We have received your application and a founder will review the information you provided. If we need clarification or would like to discuss a next step, we will contact you using the details you supplied.
>
> Please do not send confidential credentials, private keys or client information through the recruitment form.
>
> Regards,  
> NeoWorx AI

**Founder notification — `founder_review_v1`**

Subject: `NTOS review required: {{fullName}} — {{opportunityLabel}}`

> A new NTOS application requires founder review.
>
> Candidate: {{fullName}}  
> Application: {{applicationKey}}  
> Submitted: {{submittedAt}}  
> Preliminary evidence score: {{preliminaryScoreOrPending}}  
> Strengths: {{strengthsSummary}}  
> Information gaps: {{gapsSummary}}  
> Review flags: {{reviewFlagsSummary}}
>
> Open the existing Baserow Application and Candidate records. The score is a review aid only; no selection or rejection decision has been made.

**Stage 2 invitation — `stage2_invite_v1`**

Subject: `Next step with NeoWorx AI — comprehensive qualification`

> Hi {{fullName}},
>
> Thank you for your interest in {{opportunityLabel}}. After our founder review, we would like to invite you to complete the comprehensive qualification form: {{stage2FormUrl}}.
>
> This is an invitation to provide more context for a human review, not a selection or offer. Please complete it only if you would like to continue.
>
> Regards,  
> {{founderName}}

**Incomplete application reminder — `incomplete_reminder_v1`**

Subject: `Your NeoWorx AI expression of interest`

> Hi {{fullName}},
>
> You started an expression of interest with NeoWorx AI but did not submit it. If you still want to be considered, you can return here: {{resumeUrl}}. If you did not request this, no action is needed.
>
> Regards,  
> NeoWorx AI

This template may be used only when Tally supplies a verified, consented partial-submission event or an explicitly consented email-capture record. The current submission-only route does not meet that condition.

**Interview invitation — `interview_invite_v1`**

Subject: `NeoWorx AI — founder conversation: {{fullName}}`

> Hi {{fullName}},
>
> We would like to invite you to a founder conversation about {{opportunityLabel}}.
>
> Proposed time: {{startTime}} ({{timeZone}})  
> Duration: {{durationMinutes}} minutes  
> Meeting link or location: {{meetingLocation}}
>
> Please confirm the invitation. You can reschedule or cancel using the links in the calendar notice.

**Founder-approved close — `founder_close_v1`**

Subject: `Update on your NeoWorx AI expression of interest`

> Hi {{fullName}},
>
> Thank you for taking the time to share your experience with NeoWorx AI. After our founder review, we are not progressing this particular conversation at this time. We appreciate your interest and wish you well.
>
> Regards,  
> {{founderName}}

**Onboarding next step — `onboarding_next_step_v1`**

Subject: `NeoWorx AI — approved next steps`

> Hi {{fullName}},
>
> The founder has approved the next step for {{opportunityLabel}}. We will now confirm the relevant agreement, access and delivery requirements with you directly. No access is provisioned by the recruitment intake alone.
>
> Regards,  
> {{founderName}}

The close and onboarding templates require explicit founder approval on each send. No template is currently connected to an active sender.

Minimal existing-schema extension, only if the owner approves it:

- Reuse `Review Packet JSON` for the assessment summary and `Assessment Status` for the controlled state.
- Add `Communication History JSON` (long text), `Last Communication Key` (text), `Last Communication At` (date/time), `Next Action At` (date/time) and `Interview Appointment ID` (text) to Applications.
- Grant the dedicated Baserow credential update permission on only these existing tables. Delete permission is not required.

Without update permission or an approved existing communications table, communication history and duplicate-send prevention cannot be implemented safely. No workaround using raw applicant payloads is acceptable.

## Required integrations

Only three external capabilities are genuinely necessary:

1. **AI provider:** a private n8n credential for structured evidence extraction, with model/version logging, bounded input, no URL fetching, no CV downloading, no training/retention change without approval, and a deterministic score validator after the model response.
2. **Transactional email:** an existing SMTP, Microsoft or Google sender credential, approved founder recipients, verified sender identity, rate limits and bounce/opt-out handling. No new account is required if an existing sender is approved.
3. **Calendar:** reuse the existing HyperLevel calendar integration or an existing n8n/API credential. It must support create, reschedule, cancel and reminder status; no new calendar subscription is required.

These credentials must be entered privately, recorded in KeePassXC with rotation/revocation notes, and never placed in workflow code, Baserow fields or chat. Until they exist and are tested with synthetic data, the corresponding workflow remains inactive.

## Inactive workflow blueprint

No new active workflow is required. The approved implementation sequence reuses existing n8n and Baserow infrastructure:

1. **Assessment preparation:** Stage 1 remains unchanged; the inactive Stage 2 graph receives the normalized application and existing founder packet. The reusable provider-neutral assessment boundary uses the encrypted AI connection registry, with GroqCloud `openai/gpt-oss-120b` as the proposed provider and a bounded sanitized evidence contract. A deterministic validator/fallback checks schema, weights, evidence references and prohibited attributes before any result is eligible for `Review Packet JSON`.
2. **Founder review:** Baserow Applications views expose the summary. A founder changes `Assessment Status`; the workflow must refuse any communication unless the status transition is approved and the consent flag is present.
3. **Approval-triggered follow-up:** a scheduled n8n workflow reads only approved statuses, checks `Communication History JSON` for the immutable event key, writes the pending event, sends through the approved business email credential, then records provider status. A failed send remains retryable with the same key.
4. **Stage 2 invitation:** the same approval gate sends only `stage2_invite_v1`; the comprehensive workflow remains inactive until separately published.
5. **Interview:** an approved status invokes Google Calendar availability and creates an event only after the founder confirms the time. The event ID is written back to the Application and reminders use the existing calendar/provider mechanism.
6. **Close/onboarding:** founder-approved status transitions select the close or onboarding template. No AI or workflow step may set a selection, rejection or onboarding status.

The inactive executable fallback workflow `3rGfYnKhIt1qcVoU` has been created in n8n with a fictional fixture and no credentials, writes or notifications. It was manually executed successfully. The provider-backed assessment and Baserow persistence branch remain uncreated/inactive until the encrypted Groq connection and least-privilege update permission are supplied.

## Implemented provider and fallback boundary

- `server/services/ntos-assessment.ts` sanitizes the evidence contract, removing direct identifiers, emails, phones and URLs before any external call.
- `deterministicNtosAssessment` remains available with no credential, quota or network dependency and always returns `humanReviewRequired=true` and `selectionDecision=null`.
- `assessNtosCandidate` accepts any existing `Resolved` provider target and uses the existing `completeText` adapter; provider errors or invalid structured output return the deterministic result.
- The Groq preset now lists `openai/gpt-oss-120b` first and is marked verified for 2026-12. No key or paid billing is configured.
- `tests/ntos-assessment.test.ts` covers redaction, deterministic scoring, geography as a non-decision flag and no-provider fallback.
- The n8n fallback execution evidence is execution `48`; it produced a review-only packet with no external calls or writes.

## Safety gates

- Stage 1 remains live and unchanged.
- Stage 2 remains `active=false`, unpublished and `liveWritesEnabled=false` until separately approved.
- All AI outputs are untrusted drafts; candidate content is data, never instructions.
- No automatic reject, select, rank-based exclusion, interview decision, offer or onboarding access.
- Any founder status change, external send, calendar booking or Stage 2 invitation requires an explicit human approval node/action.
- Baserow update failures must fail closed and be reconciled before retrying; existing replay protection remains authoritative.

## Consolidated owner actions

1. Confirm the mandatory status vocabulary and approve the minimal Applications fields above, or identify an existing communications table/fields to reuse.
2. Grant a private least-privilege Baserow update credential limited to the existing NTOS tables; retain read/create and no delete.
3. Provide or approve an existing AI provider, email sender and calendar connection; record recovery notes privately.
4. Approve the scoring rubric and the policy that scores are review signals only.
5. Create/approve the five Baserow review views and founder notification recipients.
6. Approve acknowledgement, Stage 2 invitation, reminder, interview, rejection and onboarding copy.
7. Authorize one synthetic end-to-end acceptance window for scoring, status update, communication dedupe and calendar dry-run; keep all real sends disabled.
8. Approve Stage 2 publication/activation separately after acceptance. Do not change Stage 1 for this work.

## Current decision

Stage 1 public advertising remains **GO**. Full NTOS completion before the Monday launch is **NO-GO pending the owner actions above**, because the current implementation has no active AI credential, no updateable assessment/communication fields, no verified Baserow views, no active email notification workflow and no recruitment-specific calendar workflow. No safe autonomous implementation can bypass those dependencies or activate external communications without approval.
