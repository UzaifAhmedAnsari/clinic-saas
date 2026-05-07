import { describe, expect, it } from 'vitest';
import { availabilitySchema, doctorSchema, doctorUpdateSchema, serviceSchema, slotsQuerySchema } from '@clinicops/shared';

describe('phase 3 doctors/services/availability validation', () => {
  it('accepts a complete doctor create payload', () => {
    const payload = doctorSchema.parse({
      name: 'Dr. Lina Patel',
      email: 'lina@clinicops.dev',
      phone: '+1 555 0144',
      specialization: 'Family Medicine',
      bio: 'Primary care provider',
      consultationFee: '85.50'
    });
    expect(payload.consultationFee).toBe(85.5);
  });

  it('accepts partial doctor updates without requiring email', () => {
    expect(doctorUpdateSchema.parse({ specialization: 'Pediatrics', isActive: true })).toEqual({ specialization: 'Pediatrics', isActive: true });
  });

  it('validates clinic service duration and price', () => {
    expect(serviceSchema.parse({ name: 'General Consultation', price: '80', durationMins: '30' })).toEqual({
      name: 'General Consultation',
      price: 80,
      durationMins: 30
    });
  });

  it('rejects invalid availability time ranges', () => {
    expect(() => availabilitySchema.parse({ dayOfWeek: 1, startTime: '17:00', endTime: '09:00', slotMins: 30 })).toThrow();
  });

  it('accepts slot query dates in YYYY-MM-DD format', () => {
    expect(slotsQuerySchema.parse({ date: '2026-05-04', durationMins: '30' })).toEqual({ date: '2026-05-04', durationMins: 30 });
  });
});
