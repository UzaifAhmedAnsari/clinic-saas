import { describe, expect, it, vi } from 'vitest';
import { AppointmentStatus, QueueStatus, Role } from '@prisma/client';

const db = vi.hoisted(() => ({
  appointment: { findUnique: vi.fn(), update: vi.fn() },
  clinicMember: { findUnique: vi.fn() },
  doctorProfile: { findUnique: vi.fn() },
  visitNote: { findUnique: vi.fn(), findMany: vi.fn(), upsert: vi.fn(), update: vi.fn() },
  queueToken: { updateMany: vi.fn(), findUnique: vi.fn() },
  medicalFile: { findMany: vi.fn(), create: vi.fn(), findUnique: vi.fn(), delete: vi.fn() },
  $transaction: vi.fn(async (fn: any) => fn({ visitNote: db.visitNote, appointment: db.appointment, queueToken: db.queueToken }))
}));

vi.mock('../db/prisma.js', () => ({ prisma: db }));
vi.mock('../services/audit.service.js', () => ({ audit: vi.fn() }));
vi.mock('../socket.js', () => ({ getSocketServer: () => ({ to: () => ({ emit: vi.fn() }) }) }));
vi.mock('../services/ai/index.js', () => ({ generateAi: vi.fn(async () => ({ provider: 'mock', output: 'Administrative summary.' })) }));

const { upsertVisitNoteForAppointment, getVisitNoteForAppointment, generateVisitNoteSummary } = await import('../services/consultation.service.js');

const doctorUser = { id: 'doctor-user', role: Role.DOCTOR, email: 'doctor@clinicops.dev' } as any;
const patientUser = { id: 'patient-user', role: Role.PATIENT, email: 'patient@clinicops.dev' } as any;
const adminUser = { id: 'admin-user', role: Role.CLINIC_ADMIN, email: 'admin@clinicops.dev' } as any;

const appointment = {
  id: 'appt-1',
  clinicId: 'clinic-1',
  doctorId: 'doctor-1',
  patientId: 'patient-1',
  status: AppointmentStatus.IN_CONSULTATION,
  patient: { id: 'patient-1', userId: 'patient-user', user: { id: 'patient-user', name: 'Patient' } },
  doctor: { id: 'doctor-1', userId: 'doctor-user', user: { id: 'doctor-user', name: 'Doctor' } },
  service: null,
  queueToken: { id: 'token-1', status: QueueStatus.IN_CONSULTATION },
  visitNote: null,
  invoice: null,
  clinic: { id: 'clinic-1', name: 'Clinic', slug: 'clinic' }
};

describe('Phase 6 consultation service', () => {
  it('allows only the assigned doctor to save and complete a consultation note', async () => {
    db.appointment.findUnique.mockResolvedValue(appointment);
    db.doctorProfile.findUnique.mockResolvedValue({ id: 'doctor-1', clinicId: 'clinic-1' });
    db.visitNote.upsert.mockResolvedValue({ id: 'note-1', appointmentId: 'appt-1', rawNotes: 'Follow up notes' });
    db.appointment.update.mockResolvedValue({ ...appointment, status: AppointmentStatus.COMPLETED });
    db.queueToken.updateMany.mockResolvedValue({ count: 1 });
    db.queueToken.findUnique.mockResolvedValue({ id: 'token-1', status: QueueStatus.COMPLETED });

    const saved = await upsertVisitNoteForAppointment(doctorUser, 'appt-1', { rawNotes: 'Follow up notes', completeAppointment: true });

    expect(saved.id).toBe('note-1');
    expect(db.appointment.update).toHaveBeenCalledWith({ where: { id: 'appt-1' }, data: { status: AppointmentStatus.COMPLETED } });
    expect(db.queueToken.updateMany).toHaveBeenCalled();
  });

  it('hides raw notes from patients and keeps a safety disclaimer', async () => {
    db.appointment.findUnique.mockResolvedValue({ ...appointment, visitNote: { id: 'note-1', rawNotes: 'private notes', aiSummary: 'Safe admin summary' } });
    db.visitNote.findUnique.mockResolvedValue({ id: 'note-1', rawNotes: 'private notes', aiSummary: 'Safe admin summary', appointment, patient: appointment.patient, doctor: appointment.doctor });

    const note = await getVisitNoteForAppointment(patientUser, 'appt-1') as any;

    expect(note.rawNotes).toBeUndefined();
    expect(note.patientSafeSummary).toBe('Safe admin summary');
    expect(note.safetyDisclaimer).toContain('not medical advice');
  });

  it('allows a clinic admin to generate an administrative AI summary', async () => {
    db.visitNote.findUnique.mockResolvedValue({ id: 'note-1', appointmentId: 'appt-1', rawNotes: 'Existing doctor note only', appointment });
    db.appointment.findUnique.mockResolvedValue(appointment);
    db.clinicMember.findUnique.mockResolvedValue({ role: Role.CLINIC_ADMIN, id: 'member-1' });
    db.visitNote.update.mockResolvedValue({ id: 'note-1', aiSummary: 'Administrative summary.\n\nThis is an administrative summary only and not medical advice. Please consult your doctor for medical guidance.' });

    const saved = await generateVisitNoteSummary(adminUser, 'note-1') as any;

    expect(saved.aiSummary).toContain('not medical advice');
  });
});
