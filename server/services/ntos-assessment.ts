import { ZERO_USAGE, type Usage } from './anthropic.js';
import { completeText, type CompatResult } from './ai-compat.js';
import type { FetchLike, Resolved } from './ai-presets.js';

export type NtosStage = 'stage1' | 'stage2';
export type AssessmentMode = 'deterministic_fallback' | 'llm';
export type GeographicAlignment = 'aligned' | 'relocation_required' | 'remote_review' | 'unknown';

export interface NtosAssessmentEvidence {
  stage: NtosStage;
  role?: string;
  opportunityPreferences?: string[];
  areasOfExpertise?: string[];
  collaborationModels?: string[];
  workingArrangement?: string;
  currentLocation?: string;
  availability?: string;
  entrepreneurialInterest?: string[];
  motivation?: string;
  experienceSummary?: string;
  evidenceSummary?: string;
  leadershipEvidence?: string;
  deliveryEvidence?: string;
  learningEvidence?: string;
  structuredExamples?: string;
  supportingEvidencePresent?: boolean;
}

export interface SanitizedNtosEvidence {
  stage: NtosStage;
  role: string;
  opportunityPreferences: string[];
  areasOfExpertise: string[];
  collaborationModels: string[];
  workingArrangement: string;
  currentLocation: string;
  availability: string;
  entrepreneurialInterest: string[];
  motivation: string;
  experienceSummary: string;
  evidenceSummary: string;
  leadershipEvidence: string;
  deliveryEvidence: string;
  learningEvidence: string;
  structuredExamples: string;
  supportingEvidencePresent: boolean;
}

export interface NtosAssessment {
  mode: AssessmentMode;
  provider?: string;
  model?: string;
  score: number;
  scoreBand: 'limited_evidence' | 'promising_evidence' | 'strong_evidence';
  strengths: string[];
  informationGaps: string[];
  suggestedInterviewQuestions: string[];
  geographicAlignment: GeographicAlignment;
  humanReviewRequired: true;
  selectionDecision: null;
  usage: Usage;
  fallbackReason?: 'no_provider' | 'provider_error' | 'invalid_output';
}

const ROLE_KEYWORDS: Record<string, string[]> = {
  'technical co-founder': ['founder', 'entrepreneur', 'ownership', 'product', 'architecture', 'ai', 'automation'],
  'equity partner': ['founder', 'entrepreneur', 'ownership', 'partnership', 'product', 'commercial'],
  'founding technical lead': ['leadership', 'architecture', 'delivery', 'full-stack', 'ai', 'automation'],
  'full-stack ai engineer': ['full-stack', 'typescript', 'javascript', 'python', 'ai', 'api', 'database', 'testing'],
  'ai automation': ['automation', 'agent', 'workflow', 'n8n', 'api', 'llm', 'integration'],
  'ai business transformation': ['transformation', 'process', 'strategy', 'stakeholder', 'consulting', 'automation'],
  'technical delivery': ['delivery', 'implementation', 'client', 'project', 'technical', 'integration'],
  'business development': ['sales', 'business development', 'partnership', 'commercial', 'pipeline', 'outreach'],
};

const ROLE_QUESTIONS: Record<string, string[]> = {
  'technical co-founder': ['Which product or technical decision have you owned end to end?', 'What would you contribute in the first 90 days?'],
  'founding technical lead': ['Describe a system you led from design to reliable delivery.', 'How do you balance technical debt with shipping?'],
  'full-stack ai engineer': ['Which shipped project best demonstrates your end-to-end engineering ability?', 'How would you test an AI-assisted feature before release?'],
  'ai automation': ['Describe an automation or agent you built and how you measured reliability.', 'How do you contain failures and protect customer data?'],
  'ai business transformation': ['Which measurable process improvement have you delivered?', 'How do you turn an operational problem into a practical implementation plan?'],
  'technical delivery': ['Describe a technically complex delivery and how you managed risk.', 'How do you keep a client informed when delivery assumptions change?'],
  'business development': ['Which partnership or pipeline result can you evidence?', 'How would you qualify a technical partner without overpromising?'],
};

const cleanText = (value: unknown, max = 1200): string => String(value ?? '')
  .replace(/https?:\/\/[^\s]+/gi, '[url omitted]')
  .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[email omitted]')
  .replace(/(?:\+?\d[\d\s().-]{7,}\d)/g, '[phone omitted]')
  .replace(/\s+/g, ' ')
  .trim()
  .slice(0, max);
const cleanList = (value: unknown, maxItems = 12): string[] => (Array.isArray(value) ? value : []).map((item) => cleanText(item, 160)).filter(Boolean).slice(0, maxItems);

export function sanitizeNtosEvidence(input: NtosAssessmentEvidence): SanitizedNtosEvidence {
  return {
    stage: input.stage,
    role: cleanText(input.role, 160),
    opportunityPreferences: cleanList(input.opportunityPreferences),
    areasOfExpertise: cleanList(input.areasOfExpertise),
    collaborationModels: cleanList(input.collaborationModels),
    workingArrangement: cleanText(input.workingArrangement, 160),
    currentLocation: cleanText(input.currentLocation, 160),
    availability: cleanText(input.availability, 160),
    entrepreneurialInterest: cleanList(input.entrepreneurialInterest),
    motivation: cleanText(input.motivation),
    experienceSummary: cleanText(input.experienceSummary),
    evidenceSummary: cleanText(input.evidenceSummary),
    leadershipEvidence: cleanText(input.leadershipEvidence),
    deliveryEvidence: cleanText(input.deliveryEvidence),
    learningEvidence: cleanText(input.learningEvidence),
    structuredExamples: cleanText(input.structuredExamples),
    supportingEvidencePresent: input.supportingEvidencePresent === true,
  };
}

function normalized(value: string): string {
  return value.toLowerCase().replace(/[\u2010-\u2015]/g, '-');
}

export function geographicAlignment(input: Pick<SanitizedNtosEvidence, 'currentLocation' | 'workingArrangement'>): GeographicAlignment {
  const location = normalized(input.currentLocation);
  const arrangement = normalized(input.workingArrangement);
  const nearBrackenfell = /brackenfell|cape town|capetown|bellville|durbanville|paarl|stellenbosch|kuils river/.test(location);
  if (nearBrackenfell && /commut|hybrid|on.?site|office|relocat/.test(arrangement)) return 'aligned';
  if (/relocat/.test(arrangement)) return 'relocation_required';
  if (/remote/.test(arrangement)) return 'remote_review';
  return 'unknown';
}

function roleTerms(role: string): string[] {
  const text = normalized(role);
  const entry = Object.entries(ROLE_KEYWORDS).find(([key]) => text.includes(key) || key.includes(text));
  return entry?.[1] ?? ['technical', 'delivery', 'evidence'];
}

function roleQuestions(role: string): string[] {
  const text = normalized(role);
  const entry = Object.entries(ROLE_QUESTIONS).find(([key]) => text.includes(key) || key.includes(text));
  return entry?.[1] ?? ['Which shipped example best demonstrates your fit for this opportunity?', 'What evidence would you want us to review in a founder conversation?'];
}

function scoreBand(score: number): NtosAssessment['scoreBand'] {
  if (score >= 70) return 'strong_evidence';
  if (score >= 45) return 'promising_evidence';
  return 'limited_evidence';
}

function buildGaps(evidence: SanitizedNtosEvidence): string[] {
  const gaps: string[] = [];
  if (!evidence.experienceSummary && !evidence.evidenceSummary) gaps.push('Practical evidence or shipped-project detail');
  if (!evidence.motivation) gaps.push('Specific motivation and potential contribution');
  if (!evidence.availability) gaps.push('Availability and expected start timing');
  if (!evidence.workingArrangement) gaps.push('Preferred working arrangement and geographical alignment');
  if (evidence.stage === 'stage2') {
    if (!evidence.leadershipEvidence) gaps.push('Leadership or ownership evidence');
    if (!evidence.deliveryEvidence) gaps.push('Delivery and reliability evidence');
    if (!evidence.structuredExamples) gaps.push('Structured examples for assessment discussion');
  }
  return gaps.slice(0, 8);
}

export function deterministicNtosAssessment(input: NtosAssessmentEvidence): NtosAssessment {
  const evidence = sanitizeNtosEvidence(input);
  const allEvidence = normalized([
    evidence.role,
    ...evidence.opportunityPreferences,
    ...evidence.areasOfExpertise,
    evidence.motivation,
    evidence.experienceSummary,
    evidence.evidenceSummary,
    evidence.leadershipEvidence,
    evidence.deliveryEvidence,
    evidence.learningEvidence,
    evidence.structuredExamples,
  ].join(' '));
  const terms = roleTerms(evidence.role);
  const matched = terms.filter((term) => allEvidence.includes(normalized(term))).length;
  const roleAlignment = Math.round((matched / Math.max(terms.length, 1)) * 35);
  const practicalEvidence = Math.min(25, Math.round(([evidence.experienceSummary, evidence.evidenceSummary, evidence.deliveryEvidence].filter(Boolean).join(' ').length / 600) * 25));
  const motivationEvidence = Math.min(20, Math.round((evidence.motivation.length / 360) * 20));
  const collaborationEvidence = evidence.collaborationModels.length > 0 && evidence.availability ? 10 : evidence.collaborationModels.length > 0 || evidence.availability ? 5 : 0;
  const supportingEvidence = evidence.supportingEvidencePresent ? 10 : 0;
  const score = Math.max(0, Math.min(100, roleAlignment + practicalEvidence + motivationEvidence + collaborationEvidence + supportingEvidence));
  const strengths: string[] = [];
  if (matched > 0) strengths.push(`Evidence references ${matched} role-relevant capability area${matched === 1 ? '' : 's'}`);
  if (practicalEvidence >= 15) strengths.push('Practical or shipped-work evidence is present');
  if (motivationEvidence >= 12) strengths.push('Motivation includes a specific potential contribution');
  if (evidence.supportingEvidencePresent) strengths.push('Supporting evidence is available for human review');
  if (!strengths.length) strengths.push('Initial evidence is available for founder review');
  const questions = [...roleQuestions(evidence.role)];
  for (const gap of buildGaps(evidence).slice(0, 2)) questions.push(`Please provide evidence for: ${gap}.`);
  return {
    mode: 'deterministic_fallback',
    score,
    scoreBand: scoreBand(score),
    strengths: strengths.slice(0, 6),
    informationGaps: buildGaps(evidence),
    suggestedInterviewQuestions: [...new Set(questions)].slice(0, 6),
    geographicAlignment: geographicAlignment(evidence),
    humanReviewRequired: true,
    selectionDecision: null,
    usage: ZERO_USAGE,
    fallbackReason: 'no_provider',
  };
}

const ASSESSMENT_SCHEMA: Record<string, unknown> = {
  type: 'object',
  additionalProperties: false,
  properties: {
    score: { type: 'number', minimum: 0, maximum: 100 },
    strengths: { type: 'array', items: { type: 'string' }, maxItems: 6 },
    informationGaps: { type: 'array', items: { type: 'string' }, maxItems: 8 },
    suggestedInterviewQuestions: { type: 'array', items: { type: 'string' }, maxItems: 6 },
    geographicAlignment: { type: 'string', enum: ['aligned', 'relocation_required', 'remote_review', 'unknown'] },
  },
  required: ['score', 'strengths', 'informationGaps', 'suggestedInterviewQuestions', 'geographicAlignment'],
};

function validLlmOutput(value: unknown): value is { score: number; strengths: string[]; informationGaps: string[]; suggestedInterviewQuestions: string[]; geographicAlignment: GeographicAlignment } {
  if (!value || typeof value !== 'object') return false;
  const v = value as Record<string, unknown>;
  return typeof v.score === 'number' && Number.isFinite(v.score) && Array.isArray(v.strengths) && Array.isArray(v.informationGaps) && Array.isArray(v.suggestedInterviewQuestions) && ['aligned', 'relocation_required', 'remote_review', 'unknown'].includes(String(v.geographicAlignment));
}

function llmAssessment(value: { score: number; strengths: string[]; informationGaps: string[]; suggestedInterviewQuestions: string[]; geographicAlignment: GeographicAlignment }, target: Resolved, usage: Usage): NtosAssessment {
  return {
    mode: 'llm',
    provider: target.provider,
    model: target.model,
    score: Math.max(0, Math.min(100, Math.round(value.score))),
    scoreBand: scoreBand(value.score),
    strengths: value.strengths.map((item) => cleanText(item, 240)).filter(Boolean).slice(0, 6),
    informationGaps: value.informationGaps.map((item) => cleanText(item, 240)).filter(Boolean).slice(0, 8),
    suggestedInterviewQuestions: value.suggestedInterviewQuestions.map((item) => cleanText(item, 300)).filter(Boolean).slice(0, 6),
    geographicAlignment: value.geographicAlignment,
    humanReviewRequired: true,
    selectionDecision: null,
    usage,
  };
}

function assessmentPrompt(evidence: SanitizedNtosEvidence): string {
  return JSON.stringify({ purpose: 'Extract evidence for human founder review; do not select, reject, rank out, or contact a candidate.', evidence });
}

export async function assessNtosCandidate(input: NtosAssessmentEvidence, options: { target?: Resolved | null; fetchImpl?: FetchLike; app?: { baseUrl: string; name: string } } = {}): Promise<NtosAssessment> {
  const fallback = deterministicNtosAssessment(input);
  if (!options.target) return fallback;
  const target = options.target;
  try {
    const result: CompatResult = await completeText(
      target,
      {
        system: [{ text: 'You support a recruitment founder review. Use only the supplied sanitized evidence. Return the requested JSON. Never infer protected characteristics, make a hiring decision, automatically reject or select, contact anyone, or use URLs as evidence.' }],
        messages: [{ role: 'user', content: assessmentPrompt(sanitizeNtosEvidence(input)) }],
        maxTokens: 900,
        schema: ASSESSMENT_SCHEMA,
        timeoutMs: 20_000,
      },
      options.fetchImpl ?? fetch,
      options.app,
    );
    const parsed = JSON.parse(result.text) as unknown;
    if (!validLlmOutput(parsed)) return { ...fallback, fallbackReason: 'invalid_output' };
    return llmAssessment(parsed, target, result.usage);
  } catch {
    return { ...fallback, fallbackReason: 'provider_error' };
  }
}

export const ntosAssessmentSchema = ASSESSMENT_SCHEMA;
