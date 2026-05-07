import { describe, expect, it } from 'vitest';
import { analyticsAiSummarySchema, analyticsRangeQuerySchema } from '@clinicops/shared';

describe('Phase 9 analytics validation', () => {
  it('accepts date range filters and coerces comparePrevious', () => {
    const parsed = analyticsRangeQuerySchema.parse({ dateFrom: '2026-05-01', dateTo: '2026-05-06', comparePrevious: 'true' });
    expect(parsed.dateFrom).toBe('2026-05-01');
    expect(parsed.dateTo).toBe('2026-05-06');
    expect(parsed.comparePrevious).toBe(true);
  });

  it('accepts scoped doctor and status filters', () => {
    const parsed = analyticsRangeQuerySchema.parse({ doctorId: 'doctor_123', status: 'COMPLETED' });
    expect(parsed.doctorId).toBe('doctor_123');
    expect(parsed.status).toBe('COMPLETED');
  });

  it('rejects invalid status and date formats', () => {
    expect(() => analyticsRangeQuerySchema.parse({ dateFrom: '05-01-2026' })).toThrow();
    expect(() => analyticsRangeQuerySchema.parse({ status: 'DONE' })).toThrow();
  });

  it('defaults AI analytics summary to include financials', () => {
    const parsed = analyticsAiSummarySchema.parse({ dateFrom: '2026-05-01', dateTo: '2026-05-06' });
    expect(parsed.includeFinancials).toBe(true);
  });
});
