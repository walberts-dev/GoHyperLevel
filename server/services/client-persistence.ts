import type { ClientQualification, NormalizedClientEnquiry } from './client-acquisition.js';

export interface ClientLeadRow {
  submission_id: string;
  contact_duplicate_key: string;
  enquiry_duplicate_key: string;
  full_name: string;
  email: string;
  phone: string;
  company_name: string;
  website: string;
  country: string;
  company_size: string;
  service_interests: string;
  budget: string;
  business_challenges: string;
  consent_to_contact: boolean;
  source_attribution: string;
  priority: ClientQualification['priority'];
  matched_services: string;
  recommended_service: string;
  next_action: string;
  pipeline_stage: ClientQualification['pipelineStage'];
  review_flags: string;
  preserved_fields: string;
  created_at: string;
  updated_at: string;
}

export interface ClientLeadStore {
  findByEnquiryKey(key: string): Promise<ClientLeadRow | null>;
  findByContactKey(key: string): Promise<ClientLeadRow | null>;
  append(row: ClientLeadRow): Promise<{ rowId: string }>;
}

export type ClientPersistenceResult =
  | { status: 'created'; rowId: string; row: ClientLeadRow }
  | { status: 'replay'; row: ClientLeadRow }
  | { status: 'duplicate_contact'; row: ClientLeadRow }
  | { status: 'blocked'; reason: 'writes_disabled' }
  | { status: 'failed'; reason: 'append_failed'; reconciliationKey: string };

export function clientLeadRow(
  enquiry: NormalizedClientEnquiry,
  qualification: ClientQualification,
  preservedFields: Record<string, unknown> = {},
): ClientLeadRow {
  return {
    submission_id: enquiry.submissionId,
    contact_duplicate_key: enquiry.contactDuplicateKey,
    enquiry_duplicate_key: enquiry.enquiryDuplicateKey,
    full_name: enquiry.fullName,
    email: enquiry.email,
    phone: enquiry.phone,
    company_name: enquiry.companyName,
    website: enquiry.website,
    country: enquiry.country,
    company_size: enquiry.companySize,
    service_interests: JSON.stringify(enquiry.serviceInterests),
    budget: enquiry.budget,
    business_challenges: enquiry.businessChallenges,
    consent_to_contact: enquiry.consentToContact,
    source_attribution: enquiry.sourceAttribution,
    priority: qualification.priority,
    matched_services: JSON.stringify(qualification.matchedServices),
    recommended_service: qualification.recommendedService,
    next_action: qualification.nextAction,
    pipeline_stage: qualification.pipelineStage,
    review_flags: JSON.stringify(qualification.reviewFlags),
    preserved_fields: JSON.stringify(preservedFields),
    created_at: enquiry.submittedAt,
    updated_at: enquiry.submittedAt,
  };
}

export async function persistClientLead(
  enquiry: NormalizedClientEnquiry,
  qualification: ClientQualification,
  store: ClientLeadStore,
  options: { writesEnabled: boolean; preservedFields?: Record<string, unknown> },
): Promise<ClientPersistenceResult> {
  if (!options.writesEnabled) return { status: 'blocked', reason: 'writes_disabled' };
  const replay = await store.findByEnquiryKey(enquiry.enquiryDuplicateKey);
  if (replay) return { status: 'replay', row: replay };
  const existingContact = await store.findByContactKey(enquiry.contactDuplicateKey);
  if (existingContact) return { status: 'duplicate_contact', row: existingContact };
  const row = clientLeadRow(enquiry, qualification, options.preservedFields);
  try {
    const result = await store.append(row);
    return { status: 'created', rowId: result.rowId, row };
  } catch {
    return { status: 'failed', reason: 'append_failed', reconciliationKey: enquiry.enquiryDuplicateKey };
  }
}
