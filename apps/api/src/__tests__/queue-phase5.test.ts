import { describe, expect, it } from 'vitest';
import { queueCreateSchema, queueListQuerySchema, queueStatusUpdateSchema } from '@clinicops/shared';

describe('phase 5 queue validation', () => {
  it('accepts appointment check-in payloads', () => {
    const data = queueCreateSchema.parse({ appointmentId: 'appt_123' });
    expect(data.appointmentId).toBe('appt_123');
  });

  it('accepts walk-in payloads with doctor and patient identity', () => {
    const data = queueCreateSchema.parse({ doctorId: 'doc_123', patientName: 'Ava Patient', patientEmail: 'ava@example.com', reason: 'Walk-in visit' });
    expect(data.doctorId).toBe('doc_123');
  });

  it('rejects incomplete walk-in payloads', () => {
    expect(() => queueCreateSchema.parse({ doctorId: 'doc_123', patientName: 'No Email' })).toThrow();
  });

  it('validates queue status updates', () => {
    const data = queueStatusUpdateSchema.parse({ status: 'CALLED' });
    expect(data.status).toBe('CALLED');
  });

  it('defaults queue list to active tokens', () => {
    const data = queueListQuerySchema.parse({});
    expect(data.includeCompleted).toBe(false);
    expect(data.limit).toBe(50);
  });
});
