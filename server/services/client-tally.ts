import type { ClientEnquiryInput } from './client-acquisition.js';

export const CLIENT_TALLY_FORM_ID = 'npXRKB';
export const CLIENT_TALLY_FORM_NAME = 'How can we help you?';

export const CLIENT_TALLY_FIELD_KEYS = {
  sourceAttribution: 'question_2l8L0b_772ca4b3-f465-4a8f-80f5-f9da0a45f629',
  fullName: 'question_KxMvkX',
  email: 'question_gq5YzD',
  companyName: 'question_LKdvkl',
  website: 'question_MaAvMk',
  positionInCompany: 'question_14rD61',
  phone: 'question_xRx2K9',
  country: 'question_RbKRpv',
  countryOtherDetail: 'question_o56oW5',
  companySize: 'question_GqvLWQ',
  serviceInterests: 'question_Ob1Lvk',
  budget: 'question_VbEVgN',
  businessChallenges: 'question_PbjlKP',
  consentToContact: 'question_EZzL9A',
} as const;

export type ClientTallyField = {
  key?: unknown;
  label?: unknown;
  type?: unknown;
  value?: unknown;
  answer?: unknown;
  options?: unknown;
};

export interface MappedClientTallySubmission {
  input: ClientEnquiryInput;
  reviewFields: {
    positionInCompany: string;
    countryOtherDetail: string;
  };
  preservedFields: Record<string, unknown>;
  unmappedKeys: string[];
}

const semanticKeys = new Set<string>(Object.values(CLIENT_TALLY_FIELD_KEYS));

function text(value: unknown): string {
  if (typeof value === 'string' || typeof value === 'number') return String(value).trim();
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    return String(record.text ?? record.label ?? record.value ?? record.id ?? '').trim();
  }
  return '';
}

function fieldValue(field: ClientTallyField | undefined): unknown {
  return field?.value ?? field?.answer;
}

function optionTexts(field: ClientTallyField | undefined): string[] {
  const value = fieldValue(field);
  const values = Array.isArray(value) ? value : value === undefined || value === null || value === '' ? [] : [value];
  const options = Array.isArray(field?.options) ? field.options : [];
  const labels = new Map(options.map((option) => {
    const item = option as Record<string, unknown>;
    return [String(item.id ?? ''), text(item.text ?? item.label ?? item.id)];
  }).filter(([id]) => id));
  return [...new Set(values.map((item) => {
    if (item && typeof item === 'object') return text(item);
    return labels.get(String(item)) ?? text(item);
  }).filter(Boolean))];
}

function truthyAnswer(field: ClientTallyField | undefined, childFields: ClientTallyField[]): boolean {
  const value = fieldValue(field);
  if (value === true || String(value).toLowerCase() === 'true') return true;
  if (optionTexts(field).length > 0) return true;
  return childFields.some((child) => {
    const childValue = fieldValue(child);
    return childValue === true || String(childValue).toLowerCase() === 'true' || String(childValue).toLowerCase() === 'yes';
  });
}

function byKey(fields: ClientTallyField[]): Map<string, ClientTallyField> {
  return new Map(fields.map((field) => [text(field.key), field]).filter(([key]) => key));
}

export function mapClientTallySubmission(
  fields: ClientTallyField[],
  submissionId: string,
  formId = CLIENT_TALLY_FORM_ID,
): MappedClientTallySubmission {
  if (formId !== CLIENT_TALLY_FORM_ID) throw new Error('Unexpected client Tally form id');
  const fieldMap = byKey(fields);
  const childCheckboxes = fields.filter((field) => text(field.key).startsWith(`${CLIENT_TALLY_FIELD_KEYS.serviceInterests}_`));
  const consentChildren = fields.filter((field) => text(field.key).startsWith(`${CLIENT_TALLY_FIELD_KEYS.consentToContact}_`));
  const services = [...new Set([...optionTexts(fieldMap.get(CLIENT_TALLY_FIELD_KEYS.serviceInterests)), ...childCheckboxes.filter((field) => truthyAnswer(field, [])).map((field) => text(field.label))].filter(Boolean))];
  const preservedFields = Object.fromEntries(fields.map((field) => [text(field.key), fieldValue(field)]).filter(([key]) => key));
  const mappedChildKeys = new Set([...childCheckboxes, ...consentChildren].map((field) => text(field.key)));
  const unmappedKeys = fields.map((field) => text(field.key)).filter((key) => key && !semanticKeys.has(key) && !mappedChildKeys.has(key));
  const country = text(fieldMap.get(CLIENT_TALLY_FIELD_KEYS.country) && optionTexts(fieldMap.get(CLIENT_TALLY_FIELD_KEYS.country)).join(', '));
  return {
    input: {
      submissionId,
      submittedAt: new Date().toISOString(),
      fullName: text(fieldValue(fieldMap.get(CLIENT_TALLY_FIELD_KEYS.fullName))),
      email: text(fieldValue(fieldMap.get(CLIENT_TALLY_FIELD_KEYS.email))),
      phone: text(fieldValue(fieldMap.get(CLIENT_TALLY_FIELD_KEYS.phone))),
      companyName: text(fieldValue(fieldMap.get(CLIENT_TALLY_FIELD_KEYS.companyName))),
      website: text(fieldValue(fieldMap.get(CLIENT_TALLY_FIELD_KEYS.website))),
      country,
      companySize: optionTexts(fieldMap.get(CLIENT_TALLY_FIELD_KEYS.companySize)).join(', '),
      serviceInterests: services,
      budget: optionTexts(fieldMap.get(CLIENT_TALLY_FIELD_KEYS.budget)).join(', '),
      businessChallenges: text(fieldValue(fieldMap.get(CLIENT_TALLY_FIELD_KEYS.businessChallenges))),
      consentToContact: truthyAnswer(fieldMap.get(CLIENT_TALLY_FIELD_KEYS.consentToContact), consentChildren),
      sourceAttribution: text(fieldValue(fieldMap.get(CLIENT_TALLY_FIELD_KEYS.sourceAttribution))),
    },
    reviewFields: {
      positionInCompany: text(fieldValue(fieldMap.get(CLIENT_TALLY_FIELD_KEYS.positionInCompany))),
      countryOtherDetail: text(fieldValue(fieldMap.get(CLIENT_TALLY_FIELD_KEYS.countryOtherDetail))),
    },
    preservedFields,
    unmappedKeys,
  };
}
