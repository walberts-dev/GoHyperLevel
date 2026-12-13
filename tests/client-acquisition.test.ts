import { describe, expect, it } from 'vitest';
import { buildClientCommunicationPlan, normalizeClientEnquiry, qualifyClientEnquiry } from '../server/services/client-acquisition.js';
import { CLIENT_TALLY_FIELD_KEYS, CLIENT_TALLY_FORM_ID, mapClientTallySubmission } from '../server/services/client-tally.js';
import { persistClientLead, type ClientLeadRow, type ClientLeadStore } from '../server/services/client-persistence.js';

const enquiry = normalizeClientEnquiry({
  submissionId: 'tally-client-synthetic-001',
  fullName: 'Synthetic Client',
  email: 'client@synthetic.invalid',
  companyName: 'Synthetic Systems',
  website: 'https://www.synthetic.invalid',
  country: 'South Africa',
  companySize: '11-50',
  serviceInterests: ['AI automation', 'CRM'],
  budget: 'R50,000 approved project budget',
  businessChallenges: 'We need to automate lead handling and improve customer follow-up across a growing sales pipeline.',
  consentToContact: true,
  sourceAttribution: 'linkedin',
});

describe('client acquisition boundary', () => {
  it('normalizes stable duplicate keys without changing the source submission id', () => {
    expect(enquiry.email).toBe('client@synthetic.invalid');
    expect(enquiry.companyDomain).toBe('synthetic.invalid');
    expect(enquiry.contactDuplicateKey).toBe('email:client@synthetic.invalid');
    expect(enquiry.enquiryDuplicateKey).toBe('tally:tally-client-synthetic-001');
  });

  it('qualifies deterministically and leaves the decision with a human', () => {
    const result = qualifyClientEnquiry(enquiry);
    expect(result.priority).toBe('Hot');
    expect(result.pipelineStage).toBe('New Enquiry');
    expect(result.matchedServices.length).toBeGreaterThan(0);
    expect(result.humanReviewRequired).toBe(true);
    expect(result.automatedDecision).toBeNull();
  });

  it('does not create an outreach permission when consent is absent', () => {
    const noConsent = qualifyClientEnquiry({ ...enquiry, consentToContact: false });
    expect(noConsent.priority).toBe('Nurture');
    expect(noConsent.nextAction).toContain('Do not send');
  });

  it('creates no-send, idempotent communication drafts', () => {
    const plan = buildClientCommunicationPlan(enquiry, qualifyClientEnquiry(enquiry));
    expect(plan.acknowledgement.send).toBe(false);
    expect(plan.followUps).toHaveLength(2);
    expect(new Set([plan.acknowledgement.idempotencyKey, plan.followUps[0].idempotencyKey, plan.followUps[1].idempotencyKey]).size).toBe(3);
  });

  it('maps the verified client Tally keys and preserves non-contract answers', () => {
    const mapped = mapClientTallySubmission([
      { key: CLIENT_TALLY_FIELD_KEYS.fullName, value: 'Synthetic Client' },
      { key: CLIENT_TALLY_FIELD_KEYS.email, value: 'client@synthetic.invalid' },
      { key: CLIENT_TALLY_FIELD_KEYS.companyName, value: 'Synthetic Systems' },
      { key: CLIENT_TALLY_FIELD_KEYS.country, value: ['za'], options: [{ id: 'za', text: 'South Africa' }] },
      { key: CLIENT_TALLY_FIELD_KEYS.companySize, value: ['sme'], options: [{ id: 'sme', text: '11-50 employees' }] },
      { key: CLIENT_TALLY_FIELD_KEYS.serviceInterests, value: ['automation'], options: [{ id: 'automation', text: 'Business Process & Workflow Automation' }] },
      { key: CLIENT_TALLY_FIELD_KEYS.budget, value: ['budget'], options: [{ id: 'budget', text: '$2,000-$5,000' }] },
      { key: CLIENT_TALLY_FIELD_KEYS.businessChallenges, value: 'Synthetic challenge with sufficient evidence for review.' },
      { key: CLIENT_TALLY_FIELD_KEYS.consentToContact, value: ['consent'], options: [{ id: 'consent', text: 'I agree' }] },
      { key: CLIENT_TALLY_FIELD_KEYS.positionInCompany, value: 'Founder' },
      { key: 'question_future', label: 'Future field', value: 'preserve me' },
    ], 'tally-client-synthetic-002', CLIENT_TALLY_FORM_ID);
    expect(mapped.input.email).toBe('client@synthetic.invalid');
    expect(mapped.input.serviceInterests).toEqual(['Business Process & Workflow Automation']);
    expect(mapped.input.consentToContact).toBe(true);
    expect(mapped.reviewFields.positionInCompany).toBe('Founder');
    expect(mapped.preservedFields.question_future).toBe('preserve me');
    expect(mapped.unmappedKeys).toEqual(['question_future']);
  });

  it('guards writes, replays, duplicate contacts and partial failures in the persistence boundary', async () => {
    class MemoryStore implements ClientLeadStore {
      rows: ClientLeadRow[] = [];
      failNextAppend = false;
      async findByEnquiryKey(key: string) { return this.rows.find((row) => row.enquiry_duplicate_key === key) ?? null; }
      async findByContactKey(key: string) { return this.rows.find((row) => row.contact_duplicate_key === key) ?? null; }
      async append(row: ClientLeadRow) {
        if (this.failNextAppend) { this.failNextAppend = false; throw new Error('synthetic partial failure'); }
        const rowId = `row-${this.rows.length + 1}`;
        this.rows.push(row);
        return { rowId };
      }
    }
    const store = new MemoryStore();
    const qualification = qualifyClientEnquiry(enquiry);
    expect((await persistClientLead(enquiry, qualification, store, { writesEnabled: false })).status).toBe('blocked');
    expect(store.rows).toHaveLength(0);
    expect((await persistClientLead(enquiry, qualification, store, { writesEnabled: true, preservedFields: { synthetic: true } })).status).toBe('created');
    expect((await persistClientLead(enquiry, qualification, store, { writesEnabled: true })).status).toBe('replay');
    const sameContact = normalizeClientEnquiry({ ...enquiry, submissionId: 'tally-client-synthetic-003' });
    expect((await persistClientLead(sameContact, qualification, store, { writesEnabled: true })).status).toBe('duplicate_contact');
    const failedStore = new MemoryStore();
    failedStore.failNextAppend = true;
    expect((await persistClientLead(enquiry, qualification, failedStore, { writesEnabled: true })).status).toBe('failed');
    expect(failedStore.rows).toHaveLength(0);
    expect((await persistClientLead(enquiry, qualification, failedStore, { writesEnabled: true })).status).toBe('created');
  });
});
