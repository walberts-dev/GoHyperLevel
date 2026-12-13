# NTOS provider-independent assessment integration

Status: prepared, inactive for Stage 2 and external communications.

## Implementation

`server/services/ntos-assessment.ts` is the reusable assessment boundary for NTOS, NMOS and future marketplaces. It accepts a typed evidence contract, removes direct identifiers and URLs before an external call, and returns a common result shape regardless of provider.

The existing `ai-connections` registry remains the provider boundary. GroqCloud uses the existing OpenAI-compatible wire adapter; no second SDK or provider-specific client was added. The configured model is `openai/gpt-oss-120b`. Any future provider can use the same `Resolved` target and `completeText` path.

The assessment output is advisory only:

- `humanReviewRequired` is always `true`.
- `selectionDecision` is always `null`.
- Geography is an actionable review flag, never an automatic rejection or score component.
- No messages, offers, rejection, shortlist or database update is sent by this service.

## Evidence contract and scoring rubric

The deterministic fallback and the LLM prompt use only role, opportunity preferences, expertise, collaboration model, working arrangement, location, availability, entrepreneurial interest, motivation and evidence summaries. Names, email addresses, phone numbers, CV contents, attachment URLs and arbitrary applicant records are not accepted by the external-assessment contract.

### Stage 1 preliminary evidence score

| Evidence area | Weight | Rule |
| --- | ---: | --- |
| Role-relevant capability evidence | 35 | Match the selected role to concrete expertise or delivery terms. |
| Practical or shipped-work evidence | 25 | Credit specific experience, projects or outcomes; do not credit seniority alone. |
| Motivation and potential contribution | 20 | Credit a specific contribution rather than generic enthusiasm. |
| Collaboration and availability | 10 | Credit stated collaboration model and availability. |
| Supporting evidence present | 10 | Credit only that evidence exists; a founder reviews the linked material separately. |

Geographical alignment is reported separately as `aligned`, `relocation_required`, `remote_review` or `unknown`. It is never used to reject, select or lower the score.

### Stage 2 comprehensive evidence review

The same service accepts the Stage 2 evidence fields for leadership, delivery, learning and structured examples. The LLM may extract strengths, gaps and interview questions, but the deterministic fallback uses only the supplied evidence and marks missing areas for founder review. It does not infer protected characteristics, personality, socioeconomic status, age, health, nationality or any other unsupported hiring criterion.

## Groq verification and privacy decision

As of 2026-12-11, Groq lists `openai/gpt-oss-120b` as a supported text model with JSON and reasoning capabilities. The Groq free-plan base limit shown for that model is 30 requests/minute, 1,000 requests/day, 8,000 tokens/minute and 200,000 tokens/day; the account limits page is authoritative for the actual organisation. The model page also lists paid prices, so “free tier” means quota-limited use, not an unconditional no-cost SLA.

OpenAI states that gpt-oss weights use Apache 2.0 with broad commercial use subject to the gpt-oss usage policy. Groq's Services Agreement permits integrating its Cloud Services and AI Model Services into a customer application, while making the customer responsible for permissions, notices, input rights and output review. This is not legal advice; confirm the applicable agreement and POPIA/privacy notice before sending real applicant data.

Groq says inference customer data is not retained by default, but may be temporarily logged for reliability or abuse investigation for up to 30 days. Enable Zero Data Retention in Groq Data Controls before any real applicant processing; do not use batch or fine-tuning endpoints for NTOS. Groq states customer data is retained in GCP buckets in the United States, so cross-border transfer and POPIA notice/consent must be confirmed by the owner before activation.

Official references: [Groq GPT-OSS 120B](https://console.groq.com/docs/model/openai/gpt-oss-120b), [Groq rate limits](https://console.groq.com/docs/rate-limits), [Groq data controls](https://console.groq.com/docs/your-data), [Groq Services Agreement](https://console.groq.com/docs/legal/services-agreement), [OpenAI gpt-oss licensing](https://help.openai.com/en/articles/11870455-openai-open-weight-models-gpt-oss).

## Credential setup

1. Create or use the existing GroqCloud account at `https://console.groq.com/` and do not add payment details.
2. Create a narrowly scoped API key at `https://console.groq.com/keys`; do not paste it into chat, source control, a workflow JSON export or a test fixture.
3. Store the key in KeePassXC as `NeoWorx AIOS — GroqCloud NTOS Assessment`, with the model, endpoint, creation date, owner and rotation date in notes. Store the recovery path and revocation URL, never the key in project documentation.
4. In HyperLevel, open the encrypted AI connections registry and create a text connection: provider `GroqCloud`, endpoint `https://api.groq.com/openai/v1`, auth `Bearer`, model `openai/gpt-oss-120b`, capability `text`, enabled only after the owner confirms privacy and quota controls.
5. Test the connection with a fictional non-applicant fixture. Set a low monthly/token budget and retain the deterministic fallback as the first operational recovery path.
6. Enable Groq Zero Data Retention and record the setting in KeePassXC. Review the Groq organisation limits page before any live intake.
7. Rotate by creating a replacement key, updating the encrypted connection, testing it, then revoking the old key. Recovery is the same sequence in reverse with the last known-good key; no key is recovered from logs or chat.

No Groq key is currently required to construct or run the deterministic workflow. No paid OpenAI dependency is used by the new assessment boundary.

## No-send communication templates

These remain drafts until the owner enables the corresponding workflows and confirms the sending credential.

**Applicant acknowledgement**

Subject: We received your NeoWorx AI expression of interest

Thank you for expressing interest in working with NeoWorx AI. We have received your details and will review your experience, interests and potential contribution. A founder may contact you if there is a relevant next step. Please do not reply with sensitive information or attachments unless requested.

**Founder review notification**

Subject: NTOS review required — {{role}}

A new applicant is ready for founder review. Review the evidence summary, information gaps, geographical alignment flag and suggested questions in the candidate dashboard. No automated selection or rejection has been made.

**Stage 2 invitation after approval**

Subject: Next step with NeoWorx AI

Thank you for your interest. We would like to invite you to complete the next qualification step. This invitation was approved by a founder; it is not an automated hiring decision. Please use the secure form link below and contact us if you need an accessibility or timing adjustment.

**Interview invitation after approval**

Subject: NeoWorx AI conversation — {{date}}

We would value a founder conversation about your experience and potential contribution. Please choose or confirm a suitable time using the approved scheduling link. This is an exploratory conversation and does not represent a selection decision.

**Founder-approved decline**

Subject: Update on your NeoWorx AI expression of interest

Thank you for taking the time to contact NeoWorx AI. After human review, we are not progressing with this opportunity at this time. We appreciate your interest and wish you well in your next steps.

**Founder-approved onboarding**

Subject: Welcome to NeoWorx AI — next steps

We are pleased to invite you to the agreed next step with NeoWorx AI. A founder will confirm the scope, responsibilities, commercial or partnership terms and onboarding actions with you directly. Please do not treat this message as a substitute for the written agreement.

The templates use no automated rejection, selection, promises or unsupported assessment claims. Delivery status, communication history, idempotency key and approval user must be recorded before activation.
