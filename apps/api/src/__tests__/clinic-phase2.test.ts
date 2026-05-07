import { describe, expect, it } from 'vitest';
import { clinicSchema, memberCreateSchema } from '@clinicops/shared';

describe('phase 2 clinic validation', () => {
  it('accepts production-safe clinic slugs', () => {
    expect(() => clinicSchema.parse({ name: 'Northside Clinic', slug: 'northside-clinic' })).not.toThrow();
  });

  it('rejects invalid clinic slugs', () => {
    expect(() => clinicSchema.parse({ name: 'Northside Clinic', slug: 'Northside Clinic!' })).toThrow();
  });

  it('does not allow super admin to be assigned as a clinic member role', () => {
    expect(() => memberCreateSchema.parse({ email: 'owner@clinicops.dev', role: 'SUPER_ADMIN' })).toThrow();
  });

  it('allows assignable clinic-scoped roles', () => {
    expect(memberCreateSchema.parse({ email: 'doctor@clinicops.dev', role: 'DOCTOR' })).toEqual({ email: 'doctor@clinicops.dev', role: 'DOCTOR' });
  });
});
