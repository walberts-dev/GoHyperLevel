# NeoWorx AI Client Acquisition & Onboarding

Status: **capture-only active; CRM persistence and communications inactive** (2026-12-13).

This implementation adds a deterministic, provider-independent intake boundary without changing NTOS. It reuses HyperLevel contacts, companies, opportunities, pipelines, activities, duplicate detection, Google Sheets connectors and workflow controls. HyperLevel remains the primary CRM; a private Google Sheets register is a secondary synchronized lead register for redundancy, reporting and emergency access only. No client record, notification or external communication was written by this change.

## Implemented offline boundary

- `server/services/client-acquisition.ts` normalizes the client enquiry, creates stable contact and enquiry idempotency keys, qualifies the lead deterministically, and produces no-send communication drafts.
- `server/services/client-tally.ts` maps the verified `npXRKB` webhook keys and option IDs, preserves every submitted field for the eventual approved sink, and exposes review-only position/country-detail fields without changing NTOS.
- `server/services/client-persistence.ts` is the guarded persistence boundary for the approved HyperLevel adapter. It fails closed when writes are disabled, checks enquiry replay before contact duplication, returns a reconciliation key after an append failure, and never sends communications.
- `tests/client-acquisition.test.ts` covers normalization, duplicate keys, Hot/Warm/Nurture qualification, consent handling and duplicate-send keys.
- The n8n capture workflow is active only for authenticated metadata capture. The intended inactive write boundary is: Tally HMAC -> form identity -> verified mapping -> normalization -> duplicate lookup -> deterministic qualification -> founder-review record/draft -> optional approved sink.
- Groq is not called by the deterministic path. Any later enhancement must send only sanitized requirement text, require privacy approval, retain the deterministic result as fallback, and never select, reject or contact a client automatically.

## Client field contract

The corrected Tally form is **How can we help you?** (`npXRKB`; `https://tally.so/r/npXRKB`). The earlier read-only export recorded 29 input blocks for superseded form ID `PdWWX1` and remains historical. The corrected signed delivery recorded 25 actual webhook fields, including their keys, labels, types and selectable option metadata, in `docs/releases/evidence/2026-12-13-local-client-tally-webhook-mapping-acceptance-50.json`; submitted values are excluded.

| Semantic field | Expected type | Handling |
| --- | --- | --- |
| Full name | short text | split into first/last name for the existing contact model |
| Email address | email | normalized and used as the primary contact duplicate key |
| Phone / WhatsApp | phone or short text | optional contact field |
| Company name | short text | contact/company association |
| Website | URL | normalized to a hostname for company deduplication |
| Position in company | short text | preserved as an additional founder-review field |
| Country | select or short text | retained and review-flagged when absent |
| Other country detail | short text | retained when the conditional country field is used |
| Company size | select | retained for commercial review |
| Service interests | multi-select | matched against the approved service catalogue |
| Budget | select, number or short text | classified only as clear, partial or missing; no invented amount |
| Business challenges | long text | retained for human review and deterministic matching |
| Consent to contact | checkbox | required before any approved outbound communication |
| Source attribution | hidden field or select | retained when supplied; never treated as proof of consent |

The corrected production mapping is now verified from the signed `npXRKB` delivery. Tally block IDs, labels and webhook keys remain distinct; the evidence records the actual webhook keys and option IDs/text without storing submitted values.

## Exact Tally webhook configuration

Configure the webhook on the published form **How can we help you?**:

1. Integration: **Webhooks**; event: new form submission.
2. Endpoint: `https://aios.neoworx.ai/webhook/client-enquiry-v1`.
3. Method: `POST`; content type: JSON.
4. Signing secret: generate or copy the current webhook-specific secret in Tally; store it only in the KeePassXC entry **NeoWorx AI — Tally Client Enquiry HMAC** and the n8n Crypto credential **NeoWorx AI — Tally Client Enquiry HMAC**. This must not reuse any NTOS credential.
5. In n8n, enable **Raw Body** and compute HMAC-SHA256/Base64 over the original raw UTF-8 request body. Read `Tally-Signature` case-insensitively. Missing, malformed or unequal signatures must return HTTP 401 before normalization.
6. Validate `eventType=FORM_RESPONSE` and the verified client form ID before any read or write. Reject unknown forms and replayed `eventId`/`submissionId` values without side effects.
7. Keep the webhook response within Tally's 10-second window. The persistence branch must finish before a success response; errors must not be acknowledged as successful deliveries.
8. Keep the capture workflow active only for the one signed, metadata-only delivery; keep CRM persistence and external communications inactive until the current form mapping, sink credentials and owner approvals are complete.

The active capture boundary is a separate seven-node n8n workflow: Webhook with Raw Body enabled -> Crypto HMAC-SHA256/Base64 -> fail-closed signature decision -> authenticated branch -> metadata-only field capture -> HTTP 200, with an invalid-signature branch returning HTTP 401. It contains no CRM, Google Sheets, email or calendar node. Earlier drafts were archived after n8n auto-selected the existing NTOS Crypto credential; the active workflow now uses the dedicated client credential and remains capture-only.

The configured corrected form ID is `npXRKB`; actual question keys, labels and option values are verified in `docs/releases/evidence/2026-12-13-local-client-tally-webhook-mapping-acceptance-50.json`. The initial delivery failed because the Crypto node read `$json.rawBody` while n8n stored the exact bytes in binary `data`; the published capture workflow now uses binary HMAC-SHA256/Base64 input and rejects any form other than `npXRKB`. Tally's official webhook documentation confirms the `Tally-Signature` SHA256 payload signature and POST/2xx delivery contract: https://tally.so/help/webhooks.

## Qualification and CRM contract

The deterministic result contains `priority` (`Hot`, `Warm`, `Nurture`), `matchedServices`, `recommendedService`, `nextAction`, `budgetSignal`, `reviewFlags`, `pipelineStage` (`New Enquiry`), `humanReviewRequired=true` and `automatedDecision=null`. It is a review aid, not an automatic commercial decision.

Use existing HyperLevel structures when the security gate permits writes:

- Contact: existing `contacts` record, deduplicated by normalized email; company association uses the existing company/domain behavior.
- Enquiry/opportunity: existing `opportunities` record in a dedicated client-acquisition pipeline using the stages `New Enquiry`, `Qualified Lead`, `Consultation Scheduled`, `Business Assessment`, `Proposal Sent`, `Negotiation`, `Won`, `Client Onboarding`, `Nurture`, `Lost`.
- Activity/history: existing activities plus a bounded communication-history custom field or activity type; every draft uses a stable idempotency key.
- Durable queue: use an n8n Data Table backed by the existing n8n PostgreSQL instance, with stable event/submission/enquiry keys, independent HyperLevel and Sheets sync state, lease/retry/dead-letter state and resulting external IDs. This is not a CRM and must remain inactive until retention and recovery are approved.

The authenticated Google Drive connection was checked read-only. The existing master portfolio/control register (`17b-mTfTF2FGGoDjJiPHwNeyTlyCp-4aQc2xGx6f-wPw`) has no suitable client lead tab, so the approved dedicated secondary register was created at `1sY9eeUR_UivVJgwvupwlWLReiOMFHNdanrftBLjS-oM`, tab `Leads`. It is owner-only/private, contains stable identifiers and sync state but no raw request body or secrets, and is not a CRM or communications trigger. The HyperLevel sink is prepared but awaits private authenticated preflight and synthetic write acceptance.

Duplicate rules are: exact `submissionId`/`eventId` replay is a no-op; normalized email reuses the contact; a distinct enquiry key may create a separate opportunity linked to that contact. Consent false never sends acknowledgement, notification, invitation or follow-up.

## Communication drafts

All templates are generated with `send=false` and require a founder approval transition. The acknowledgement says:

> Hi {{first_name}},
>
> Thank you for contacting NeoWorx. We have received your enquiry and a founder will review it personally. We will follow up only after that review.
>
> Regards,  
> NeoWorx

The founder notification includes the contact, priority, matched service, budget signal, review flags and next action, not raw attachments or unnecessary personal data. The consultation invitation is issued only after approval and includes the approved scheduling link. Follow-ups are scheduled for day 3 and day 7, with idempotency keys and stop conditions `client_responded`, `client_declined`, and `contact_opted_out`. Rejection and onboarding messages remain founder-authored templates and are not automatically sent by this inactive implementation.

## Subsequent onboarding boundary

After a founder-approved Won transition, prepare (but do not activate) the existing project template **Kunden-Onboarding**, consultation notes, business assessment, proposal approval, service-delivery handover, consent record and communication history. Calendar invitations require the existing Google Calendar credential and an approved scheduling policy; no new account or subscription is required.

## Owner gates

Current gate status: the dedicated client HMAC credential is configured and verified. HyperLevel is the primary CRM; the private `Leads` sheet is a secondary synchronized register. The inactive HyperLevel read-only preflight and queue/sync workers await their private credentials and acceptance gates.

1. Capture mapping acceptance is complete: one synthetic signed `npXRKB` delivery authenticated and was replayed through the corrected capture logic with no side effects.
2. Provision the location-bound HyperLevel client CRM API key privately under **NeoWorx AIOS — HyperLevel Client CRM API** and assign it to all four HTTP Request nodes in `mokpjYu6UCWfRVQK`.
3. Run the read-only identity, pipeline, contact, company and opportunity probes; review response shapes and zero synthetic matches.
4. Authorize one `.invalid` synthetic HyperLevel write/replay/duplicate/partial-failure acceptance window. Keep the write branch inactive until it passes.
5. Approve the n8n Data Table queue retention and recovery policy, then authorize the independent HyperLevel and private Sheets synchronization window.
6. Confirm the founder notification sender/recipient, existing business email credential, and Google Calendar credential privately before any later approval-triggered communications or scheduling.
7. Approve the privacy basis and sanitized payload boundary before enabling Groq enhancement; deterministic qualification remains the operational fallback.
