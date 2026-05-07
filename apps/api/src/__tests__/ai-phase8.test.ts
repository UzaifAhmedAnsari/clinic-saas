import { describe, expect, it, vi } from 'vitest';
import { AI_PATIENT_SAFE_DISCLAIMER, aiAdminInsightsSchema, aiConsultationSummarySchema, aiPatientSafeSummarySchema } from '@clinicops/shared';
import { MockAiProvider } from '../services/ai/mock.provider.js';
import { consultationSummaryPrompt, ensureSafetyDisclaimer, patientSafeSummaryPrompt, safeJsonParse } from '../services/ai/prompt-templates.js';

describe('Phase 8 AI assisted workflow', () => {
  it('validates consultation summary inputs from either note id or scoped text', () => {
    expect(aiConsultationSummarySchema.parse({ visitNoteId: 'note_123' }).visitNoteId).toBe('note_123');
    expect(aiConsultationSummarySchema.parse({ clinicId: 'clinic_123', input: 'Existing doctor notes only' }).clinicId).toBe('clinic_123');
    expect(() => aiConsultationSummarySchema.parse({ input: 'missing clinic' })).toThrow();
  });

  it('validates admin insight date ranges and defaults financial metrics', () => {
    const parsed = aiAdminInsightsSchema.parse({ clinicId: 'clinic_123', dateFrom: '2026-05-01', dateTo: '2026-05-04' });
    expect(parsed.includeFinancials).toBe(true);
  });

  it('validates patient-safe summary inputs', () => {
    expect(aiPatientSafeSummarySchema.parse({ appointmentId: 'appt_123' }).appointmentId).toBe('appt_123');
    expect(() => aiPatientSafeSummarySchema.parse({ input: 'missing clinic' })).toThrow();
  });

  it('prompts explicitly block diagnosis and preserve the required disclaimer', () => {
    const prompt = consultationSummaryPrompt('Existing note');
    expect(prompt).toContain('Do not add diagnosis');
    expect(prompt).toContain(AI_PATIENT_SAFE_DISCLAIMER);
    expect(patientSafeSummaryPrompt('Existing note')).toContain('patient-safe administrative visit summary');
  });

  it('normalizes provider prose into structured output with the safety disclaimer', () => {
    const parsed = safeJsonParse('Plain administrative prose');
    const safe = ensureSafetyDisclaimer(parsed);
    expect(safe.summary).toBe('Plain administrative prose');
    expect(safe.safetyDisclaimer).toBe(AI_PATIENT_SAFE_DISCLAIMER);
  });

  it('mock provider returns structured admin insights and safe patient summaries', async () => {
    const provider = new MockAiProvider();
    const admin = await provider.generate({ feature: 'admin-insights', input: '{}'});
    expect(JSON.parse(admin.output).adminActions.length).toBeGreaterThan(0);
    const patient = await provider.generate({ feature: 'patient-safe-summary', input: 'Follow up documented for next week' });
    expect(JSON.parse(patient.output).safetyDisclaimer).toBe(AI_PATIENT_SAFE_DISCLAIMER);
  });
});
