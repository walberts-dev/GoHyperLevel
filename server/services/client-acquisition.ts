import { normalizeEmail } from '../core/util.js';

export const CLIENT_PIPELINE_STAGES = [
  'New Enquiry',
  'Qualified Lead',
  'Consultation Scheduled',
  'Business Assessment',
  'Proposal Sent',
  'Negotiation',
  'Won',
  'Client Onboarding',
  'Nurture',
  'Lost',
] as const;

export type ClientPipelineStage = (typeof CLIENT_PIPELINE_STAGES)[number];
export type ClientLeadPriority = 'Hot' | 'Warm' | 'Nurture';
export type ClientBudgetSignal = 'clear' | 'partial' | 'missing';

export interface ClientEnquiryInput {
  submissionId: string;
  submittedAt?: string;
  fullName?: string;
  email: string;
  phone?: string;
  companyName?: string;
  website?: string;
  country?: string;
  companySize?: string;
  serviceInterests?: string[] | string;
  budget?: string;
  businessChallenges?: string;
  consentToContact: boolean;
  sourceAttribution?: string;
}

export interface NormalizedClientEnquiry {
  submissionId: string;
  submittedAt: string;
  fullName: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  companyName: string;
  website: string;
  companyDomain: string;
  country: string;
  companySize: string;
  serviceInterests: string[];
  budget: string;
  businessChallenges: string;
  consentToContact: boolean;
  sourceAttribution: string;
  contactDuplicateKey: string;
  enquiryDuplicateKey: string;
}

export interface ClientQualification {
  priority: ClientLeadPriority;
  pipelineStage: ClientPipelineStage;
  budgetSignal: ClientBudgetSignal;
  matchedServices: string[];
  recommendedService: string;
  nextAction: string;
  reviewFlags: string[];
  humanReviewRequired: true;
  automatedDecision: null;
}

export interface ClientCommunicationDraft {
  idempotencyKey: string;
  status: 'draft';
  send: false;
  subject: string;
  body: string;
}

export interface ClientCommunicationPlan {
  acknowledgement: ClientCommunicationDraft;
  founderNotification: ClientCommunicationDraft;
  consultationInvitation: ClientCommunicationDraft;
  followUps: Array<ClientCommunicationDraft & { dueAfterDays: 3 | 7; stopWhen: string[] }>;
}

const SERVICE_RULES: Array<{ name: string; terms: string[] }> = [
  { name: 'AI automation and agents', terms: ['ai', 'automation', 'agent', 'workflow', 'n8n', 'integration'] },
  { name: 'Business transformation', terms: ['transformation', 'process', 'strategy', 'operations', 'efficiency'] },
  { name: 'CRM and sales automation', terms: ['crm', 'sales', 'pipeline', 'lead', 'customer', 'follow-up'] },
  { name: 'Website and digital experience', terms: ['website', 'web', 'portal', 'pwa', 'digital'] },
  { name: 'Marketplace development', terms: ['marketplace', 'platform', 'vendor', 'buyer', 'seller'] },
  { name: 'Reputation and growth systems', terms: ['reputation', 'review', 'marketing', 'growth', 'content'] },
];

const cleanText = (value: unknown, max = 1200): string => String(value ?? '')
  .replace(/[\u0000-\u001f\u007f]/g, ' ')
  .replace(/\s+/g, ' ')
  .trim()
  .slice(0, max);

const cleanList = (value: unknown): string[] => {
  const values = Array.isArray(value) ? value : typeof value === 'string' ? value.split(/[,;\n]/) : [];
  return [...new Set(values.map((item) => cleanText(item, 180)).filter(Boolean))].slice(0, 20);
};

const normalizeSearch = (value: string): string => value.toLowerCase().replace(/[^a-z0-9+#.-]+/g, ' ').trim();

function companyDomain(website: string): string {
  try {
    const host = new URL(/^https?:\/\//i.test(website) ? website : `https://${website}`).hostname.toLowerCase();
    return host.replace(/^www\./, '');
  } catch {
    return '';
  }
}

function splitName(fullName: string): { firstName: string; lastName: string } {
  const parts = fullName.split(/\s+/).filter(Boolean);
  return { firstName: parts[0] ?? '', lastName: parts.slice(1).join(' ') };
}

function budgetSignal(value: string): ClientBudgetSignal {
  if (!value) return 'missing';
  if (/\d|budget|funded|approved|investment|retainer|per month|monthly|annual/i.test(value)) return 'clear';
  return 'partial';
}

export function normalizeClientEnquiry(input: ClientEnquiryInput, now = new Date().toISOString()): NormalizedClientEnquiry {
  const submissionId = cleanText(input.submissionId, 160);
  if (!submissionId) throw new Error('submissionId is required');
  const fullName = cleanText(input.fullName, 240);
  const { firstName, lastName } = splitName(fullName);
  const email = normalizeEmail(cleanText(input.email, 320));
  if (!email || !email.includes('@')) throw new Error('A valid email is required');
  const website = cleanText(input.website, 500);
  const domain = companyDomain(website);
  const companyName = cleanText(input.companyName, 240);
  const country = cleanText(input.country, 120);
  const phone = cleanText(input.phone, 80);
  const contactDuplicateKey = `email:${email}`;
  const enquiryDuplicateKey = `tally:${submissionId}`;
  return {
    submissionId,
    submittedAt: cleanText(input.submittedAt, 80) || now,
    fullName,
    firstName,
    lastName,
    email,
    phone,
    companyName,
    website,
    companyDomain: domain,
    country,
    companySize: cleanText(input.companySize, 120),
    serviceInterests: cleanList(input.serviceInterests),
    budget: cleanText(input.budget, 240),
    businessChallenges: cleanText(input.businessChallenges, 2400),
    consentToContact: input.consentToContact === true,
    sourceAttribution: cleanText(input.sourceAttribution, 240),
    contactDuplicateKey,
    enquiryDuplicateKey,
  };
}

export function qualifyClientEnquiry(enquiry: NormalizedClientEnquiry): ClientQualification {
  const searchable = normalizeSearch([
    ...enquiry.serviceInterests,
    enquiry.businessChallenges,
    enquiry.companySize,
  ].join(' '));
  const matchedServices = SERVICE_RULES
    .map((rule) => ({ rule, score: rule.terms.filter((term) => searchable.includes(normalizeSearch(term))).length }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.rule.name.localeCompare(b.rule.name))
    .map((item) => item.rule.name);
  const signal = budgetSignal(enquiry.budget);
  const substantiveChallenge = enquiry.businessChallenges.length >= 60;
  const priority: ClientLeadPriority = !enquiry.consentToContact
    ? 'Nurture'
    : matchedServices.length > 0 && signal === 'clear' && substantiveChallenge
      ? 'Hot'
      : enquiry.consentToContact && (matchedServices.length > 0 || substantiveChallenge)
        ? 'Warm'
        : 'Nurture';
  const reviewFlags: string[] = [];
  if (!enquiry.consentToContact) reviewFlags.push('contact_consent_missing_or_declined');
  if (signal === 'missing') reviewFlags.push('budget_clarification');
  if (!matchedServices.length) reviewFlags.push('service_fit_clarification');
  if (!enquiry.companyName && !enquiry.companyDomain) reviewFlags.push('company_information_missing');
  if (!enquiry.country) reviewFlags.push('country_missing');
  if (!enquiry.sourceAttribution) reviewFlags.push('source_attribution_missing');
  const recommendedService = matchedServices[0] ?? 'Founder discovery consultation';
  const nextAction = !enquiry.consentToContact
    ? 'Do not send; retain for founder review and consent handling'
    : priority === 'Hot'
      ? 'Founder review, then approve a consultation invitation'
      : priority === 'Warm'
        ? 'Founder review and personalised acknowledgement'
        : 'Founder review, clarify fit or place in nurture';
  return {
    priority,
    pipelineStage: 'New Enquiry',
    budgetSignal: signal,
    matchedServices,
    recommendedService,
    nextAction,
    reviewFlags,
    humanReviewRequired: true,
    automatedDecision: null,
  };
}

function draft(key: string, subject: string, body: string): ClientCommunicationDraft {
  return { idempotencyKey: key, status: 'draft', send: false, subject, body };
}

export function buildClientCommunicationPlan(enquiry: NormalizedClientEnquiry, qualification: ClientQualification): ClientCommunicationPlan {
  const prefix = `client:${enquiry.enquiryDuplicateKey}`;
  const greeting = enquiry.firstName || 'there';
  return {
    acknowledgement: draft(`${prefix}:acknowledgement:v1`, 'We received your enquiry', `Hi ${greeting},\n\nThank you for contacting NeoWorx. We have received your enquiry and a founder will review it personally. We will follow up only after that review.\n\nRegards,\nNeoWorx`),
    founderNotification: draft(`${prefix}:founder-notification:v1`, `New ${qualification.priority} client enquiry`, `Review ${enquiry.fullName || enquiry.email}. Priority: ${qualification.priority}. Recommended service: ${qualification.recommendedService}. Next action: ${qualification.nextAction}.`),
    consultationInvitation: draft(`${prefix}:consultation-invitation:v1`, 'Invitation to a NeoWorx consultation', `Hi ${greeting},\n\nThank you for sharing your requirements. We would like to invite you to a consultation to understand your goals and recommend a practical next step. Please use the approved scheduling link or reply with suitable times.\n\nRegards,\nNeoWorx`),
    followUps: [
      { ...draft(`${prefix}:follow-up-3d:v1`, 'Following up on your NeoWorx enquiry', `Hi ${greeting},\n\nI am following up on your NeoWorx enquiry. If the timing is right, reply to this message and we will arrange the next step.\n\nRegards,\nNeoWorx`), dueAfterDays: 3, stopWhen: ['client_responded', 'client_declined', 'contact_opted_out'] },
      { ...draft(`${prefix}:follow-up-7d:v1`, 'Final follow-up on your NeoWorx enquiry', `Hi ${greeting},\n\nThis is a final follow-up for now. Reply whenever you are ready, and we will reopen the conversation.\n\nRegards,\nNeoWorx`), dueAfterDays: 7, stopWhen: ['client_responded', 'client_declined', 'contact_opted_out'] },
    ],
  };
}
