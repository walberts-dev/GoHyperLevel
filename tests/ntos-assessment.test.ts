import { describe, expect, it } from 'vitest';
import { deterministicNtosAssessment, geographicAlignment, sanitizeNtosEvidence, assessNtosCandidate } from '../server/services/ntos-assessment.js';

const evidence = {
  stage: 'stage1' as const,
  role: 'Full-Stack AI Engineer',
  areasOfExpertise: ['TypeScript', 'AI automation', 'APIs'],
  workingArrangement: 'Hybrid with daily commuting',
  currentLocation: 'Brackenfell, Cape Town',
  availability: 'Immediate',
  motivation: 'I would ship reliable AI workflow integrations and improve test coverage.',
  experienceSummary: 'Built and shipped a TypeScript API and an automation workflow.',
  supportingEvidencePresent: true,
};

describe('NTOS assessment privacy and fallback', () => {
  it('keeps external assessment input free of direct identifiers and URLs', () => {
    const sanitized = sanitizeNtosEvidence({ ...evidence, motivation: 'Contact me at person@example.com https://example.invalid/cv' });
    expect(sanitized).not.toHaveProperty('email');
    expect(sanitized).not.toHaveProperty('name');
    expect(JSON.stringify(sanitized)).not.toContain('example.com');
    expect(JSON.stringify(sanitized)).not.toContain('https://');
  });

  it('scores evidence deterministically without making a selection decision', () => {
    const result = deterministicNtosAssessment(evidence);
    expect(result.mode).toBe('deterministic_fallback');
    expect(result.score).toBeGreaterThan(60);
    expect(result.humanReviewRequired).toBe(true);
    expect(result.selectionDecision).toBeNull();
    expect(result.geographicAlignment).toBe('aligned');
  });

  it('reports geography as a review flag, not a rejection', () => {
    expect(geographicAlignment({ currentLocation: 'Johannesburg', workingArrangement: 'Remote' })).toBe('remote_review');
    expect(geographicAlignment({ currentLocation: 'Unknown', workingArrangement: '' })).toBe('unknown');
  });

  it('falls back when no provider credential is available', async () => {
    const result = await assessNtosCandidate(evidence);
    expect(result.mode).toBe('deterministic_fallback');
    expect(result.fallbackReason).toBe('no_provider');
  });
});
