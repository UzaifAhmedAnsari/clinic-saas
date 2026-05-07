import { describe, expect, it } from 'vitest';
import { appointmentRescheduleSchema, appointmentSelfSchema, appointmentStatusUpdateSchema, publicAppointmentSchema } from '@clinicops/shared';
import { appointmentsOverlap } from '../services/appointments.service.js';

describe('phase 4 appointment booking validation and conflict helpers', () => {
  it('accepts a public booking request with patient and slot data', () => {
    const parsed = publicAppointmentSchema.parse({
      patientName: 'Ava Patient',
      patientEmail: 'ava@example.com',
      patientPhone: '+1 555 0001',
      doctorId: 'doc_123',
      serviceId: 'svc_123',
      startTime: '2026-05-05T16:00:00.000Z',
      reason: 'General appointment request'
    });
    expect(parsed.patientEmail).toBe('ava@example.com');
    expect(parsed.startTime).toBeInstanceOf(Date);
  });

  it('accepts patient self-booking without exposing another patientId', () => {
    const parsed = appointmentSelfSchema.parse({ doctorId: 'doc_123', serviceId: 'svc_123', startTime: '2026-05-05T16:00:00.000Z' });
    expect(parsed).not.toHaveProperty('patientId');
  });

  it('rejects invalid reschedule windows', () => {
    expect(() => appointmentRescheduleSchema.parse({ startTime: '2026-05-05T16:30:00.000Z', endTime: '2026-05-05T16:00:00.000Z' })).toThrow();
  });

  it('validates appointment status payloads', () => {
    expect(appointmentStatusUpdateSchema.parse({ status: 'CONFIRMED' })).toEqual({ status: 'CONFIRMED' });
    expect(() => appointmentStatusUpdateSchema.parse({ status: 'RANDOM' })).toThrow();
  });

  it('detects appointment overlaps but allows adjacent slots', () => {
    const a = { startTime: new Date('2026-05-05T16:00:00.000Z'), endTime: new Date('2026-05-05T16:30:00.000Z') };
    const b = { startTime: new Date('2026-05-05T16:15:00.000Z'), endTime: new Date('2026-05-05T16:45:00.000Z') };
    const c = { startTime: new Date('2026-05-05T16:30:00.000Z'), endTime: new Date('2026-05-05T17:00:00.000Z') };
    expect(appointmentsOverlap(a, b)).toBe(true);
    expect(appointmentsOverlap(a, c)).toBe(false);
  });
});
