import path from 'node:path';
import { promises as fs } from 'node:fs';
import { AppointmentStatus, QueueStatus, Role, type Prisma } from '@prisma/client';
import type { z } from 'zod';
import { AI_PATIENT_SAFE_DISCLAIMER, medicalFileUploadRules, visitNoteSchema, visitNoteUpdateSchema } from '@clinicops/shared';
import { env } from '../config/env.js';
import { prisma } from '../db/prisma.js';
import { getSocketServer } from '../socket.js';
import { ApiError } from '../utils/api-error.js';
import { audit } from './audit.service.js';
import { generateAi, safeJsonParse, displaySummary } from './ai/index.js';
import { consultationSummaryPrompt } from './ai/prompt-templates.js';

type RequestUser = NonNullable<Express.Request['user']>;
type VisitNoteInput = z.infer<typeof visitNoteSchema>;
type VisitNoteUpdateInput = z.infer<typeof visitNoteUpdateSchema>;
type UploadedClinicFile = { path: string; filename: string; originalname: string; mimetype: string; size: number };

type AccessMode = 'read' | 'write' | 'ai';

const appointmentInclude = {
  clinic: { select: { id: true, name: true, slug: true } },
  doctor: { include: { user: { select: { id: true, name: true, email: true, phone: true } } } },
  patient: { include: { user: { select: { id: true, name: true, email: true, phone: true } } } },
  service: true,
  queueToken: true,
  visitNote: true,
  invoice: true
} as const;

const visitNoteInclude = {
  appointment: { include: appointmentInclude },
  patient: { include: { user: { select: { id: true, name: true, email: true, phone: true } } } },
  doctor: { include: { user: { select: { id: true, name: true, email: true, phone: true } } } }
} as const;

const fileInclude = {
  patient: { include: { user: { select: { id: true, name: true, email: true, phone: true } } } },
  uploadedBy: { select: { id: true, name: true, email: true, role: true } }
} as const;

async function clinicMember(user: RequestUser, clinicId: string) {
  if (user.role === Role.SUPER_ADMIN) return { role: Role.SUPER_ADMIN };
  return prisma.clinicMember.findUnique({ where: { clinicId_userId: { clinicId, userId: user.id } }, select: { role: true, id: true } });
}

async function doctorProfileForUser(userId: string) {
  return prisma.doctorProfile.findUnique({ where: { userId }, select: { id: true, clinicId: true } });
}

function isPatientOwner(user: RequestUser, patient?: { userId: string }) {
  return user.role === Role.PATIENT && patient?.userId === user.id;
}

function safeVisitNote<T extends Record<string, any>>(note: T) {
  const { rawNotes: _rawNotes, ...rest } = note;
  return {
    ...rest,
    patientSafeSummary: note.aiSummary ?? null,
    safetyDisclaimer: AI_PATIENT_SAFE_DISCLAIMER
  };
}

function shouldHideRawNotes(user: RequestUser, memberRole?: Role) {
  return user.role === Role.PATIENT || memberRole === Role.PATIENT || memberRole === Role.RECEPTIONIST;
}

async function requireAppointmentAccess(user: RequestUser, appointmentId: string, mode: AccessMode) {
  const appointment = await prisma.appointment.findUnique({ where: { id: appointmentId }, include: appointmentInclude });
  if (!appointment) throw new ApiError(404, 'Appointment not found', 'APPOINTMENT_NOT_FOUND');
  if (user.role === Role.SUPER_ADMIN) return { appointment, memberRole: Role.SUPER_ADMIN };

  const member = await clinicMember(user, appointment.clinicId);
  if (!member && !isPatientOwner(user, appointment.patient)) throw new ApiError(403, 'Clinic access denied', 'CLINIC_ACCESS_DENIED');

  if (mode === 'write') {
    const doctor = await doctorProfileForUser(user.id);
    if (!doctor || doctor.id !== appointment.doctorId) {
      throw new ApiError(403, 'Only the assigned doctor can write consultation notes', 'CONSULTATION_DOCTOR_ONLY');
    }
    if ([AppointmentStatus.CANCELLED, AppointmentStatus.NO_SHOW].includes(appointment.status)) {
      throw new ApiError(400, 'Cannot write consultation notes for cancelled or no-show appointments', 'INVALID_CONSULTATION_STATUS');
    }
    return { appointment, memberRole: Role.DOCTOR };
  }

  if (mode === 'ai') {
    if (member?.role === Role.CLINIC_ADMIN) return { appointment, memberRole: member.role };
    const doctor = await doctorProfileForUser(user.id);
    if (doctor?.id === appointment.doctorId) return { appointment, memberRole: Role.DOCTOR };
    throw new ApiError(403, 'Only clinic admins or assigned doctors can generate consultation summaries', 'AI_SUMMARY_FORBIDDEN');
  }

  if (isPatientOwner(user, appointment.patient)) return { appointment, memberRole: Role.PATIENT };
  if (member?.role === Role.CLINIC_ADMIN || member?.role === Role.RECEPTIONIST) return { appointment, memberRole: member.role };
  const doctor = await doctorProfileForUser(user.id);
  if (doctor?.id === appointment.doctorId) return { appointment, memberRole: Role.DOCTOR };
  throw new ApiError(403, 'You cannot access this appointment consultation', 'CONSULTATION_ACCESS_DENIED');
}

async function requirePatientAccess(user: RequestUser, patientId: string, options: { writeFile?: boolean } = {}) {
  const patient = await prisma.patientProfile.findUnique({ where: { id: patientId }, include: { user: { select: { id: true, name: true, email: true, phone: true } } } });
  if (!patient) throw new ApiError(404, 'Patient not found', 'PATIENT_NOT_FOUND');
  if (user.role === Role.SUPER_ADMIN) return { patient, memberRole: Role.SUPER_ADMIN };
  if (patient.userId === user.id) return { patient, memberRole: Role.PATIENT };
  if (!patient.clinicId) throw new ApiError(403, 'Patient is not assigned to a clinic', 'PATIENT_CLINIC_REQUIRED');

  const member = await clinicMember(user, patient.clinicId);
  if (!member) throw new ApiError(403, 'Clinic access denied', 'CLINIC_ACCESS_DENIED');
  if (member.role === Role.CLINIC_ADMIN || member.role === Role.RECEPTIONIST) return { patient, memberRole: member.role };
  if (member.role === Role.DOCTOR) {
    const doctor = await doctorProfileForUser(user.id);
    const assigned = doctor ? await prisma.appointment.findFirst({ where: { patientId, doctorId: doctor.id }, select: { id: true } }) : null;
    if (assigned) return { patient, memberRole: Role.DOCTOR };
  }
  if (options.writeFile) throw new ApiError(403, 'You cannot upload files for this patient', 'FILE_UPLOAD_FORBIDDEN');
  throw new ApiError(403, 'You cannot access this patient record', 'PATIENT_ACCESS_DENIED');
}

export async function getAppointmentForConsultation(user: RequestUser, appointmentId: string) {
  const { appointment, memberRole } = await requireAppointmentAccess(user, appointmentId, 'read');
  if (appointment.visitNote && shouldHideRawNotes(user, memberRole)) {
    return { ...appointment, visitNote: safeVisitNote(appointment.visitNote) };
  }
  return appointment;
}

export async function upsertVisitNoteForAppointment(user: RequestUser, appointmentId: string, input: VisitNoteInput) {
  const data = visitNoteSchema.parse(input);
  const { appointment } = await requireAppointmentAccess(user, appointmentId, 'write');

  const note = await prisma.$transaction(async (tx) => {
    const saved = await tx.visitNote.upsert({
      where: { appointmentId: appointment.id },
      update: { rawNotes: data.rawNotes, followUpDate: data.followUpDate },
      create: { appointmentId: appointment.id, patientId: appointment.patientId, doctorId: appointment.doctorId, rawNotes: data.rawNotes, followUpDate: data.followUpDate },
      include: visitNoteInclude
    });

    if (data.completeAppointment) {
      await tx.appointment.update({ where: { id: appointment.id }, data: { status: AppointmentStatus.COMPLETED } });
      await tx.queueToken.updateMany({ where: { appointmentId: appointment.id }, data: { status: QueueStatus.COMPLETED, completedAt: new Date() } });
    }
    return saved;
  });

  if (data.completeAppointment) {
    const token = await prisma.queueToken.findUnique({ where: { appointmentId: appointment.id } });
    if (token) getSocketServer()?.to(appointment.clinicId).emit('queue:token-completed', token);
  }
  await audit({ userId: user.id, clinicId: appointment.clinicId, action: data.completeAppointment ? 'consultation.completed' : 'consultation.note_saved', entity: 'VisitNote', entityId: note.id, metadata: { appointmentId } });
  return note;
}

export async function getVisitNoteForAppointment(user: RequestUser, appointmentId: string) {
  const { appointment, memberRole } = await requireAppointmentAccess(user, appointmentId, 'read');
  const note = await prisma.visitNote.findUnique({ where: { appointmentId: appointment.id }, include: visitNoteInclude });
  if (!note) return null;
  return shouldHideRawNotes(user, memberRole) ? safeVisitNote(note) : note;
}

export async function updateVisitNote(user: RequestUser, visitNoteId: string, input: VisitNoteUpdateInput) {
  const existing = await prisma.visitNote.findUnique({ where: { id: visitNoteId }, include: { appointment: true } });
  if (!existing) throw new ApiError(404, 'Visit note not found', 'VISIT_NOTE_NOT_FOUND');
  const data = visitNoteUpdateSchema.parse(input);
  await requireAppointmentAccess(user, existing.appointmentId, 'write');

  const saved = await prisma.$transaction(async (tx) => {
    const updated = await tx.visitNote.update({
      where: { id: visitNoteId },
      data: { rawNotes: data.rawNotes, followUpDate: data.followUpDate ?? undefined },
      include: visitNoteInclude
    });
    if (data.completeAppointment) {
      await tx.appointment.update({ where: { id: existing.appointmentId }, data: { status: AppointmentStatus.COMPLETED } });
      await tx.queueToken.updateMany({ where: { appointmentId: existing.appointmentId }, data: { status: QueueStatus.COMPLETED, completedAt: new Date() } });
    }
    return updated;
  });
  await audit({ userId: user.id, clinicId: existing.appointment.clinicId, action: 'consultation.note_updated', entity: 'VisitNote', entityId: saved.id });
  return saved;
}

export async function generateVisitNoteSummary(user: RequestUser, visitNoteId: string) {
  const note = await prisma.visitNote.findUnique({ where: { id: visitNoteId }, include: { appointment: true } });
  if (!note) throw new ApiError(404, 'Visit note not found', 'VISIT_NOTE_NOT_FOUND');
  const { appointment } = await requireAppointmentAccess(user, note.appointmentId, 'ai');
  const result = await generateAi({
    feature: 'consultation-summary',
    clinicId: appointment.clinicId,
    userId: user.id,
    prompt: consultationSummaryPrompt(note.rawNotes)
  });
  const saved = await prisma.visitNote.update({
    where: { id: note.id },
    data: { aiSummary: displaySummary(safeJsonParse(result.output)) },
    include: visitNoteInclude
  });
  await audit({ userId: user.id, clinicId: appointment.clinicId, action: 'consultation.ai_summary_generated', entity: 'VisitNote', entityId: note.id, metadata: { provider: result.provider } });
  return saved;
}

export async function listPatientVisitsForUser(user: RequestUser, patientId: string) {
  const { patient, memberRole } = await requirePatientAccess(user, patientId);
  const where: Prisma.VisitNoteWhereInput = { patientId: patient.id };
  if (memberRole === Role.DOCTOR) {
    const doctor = await doctorProfileForUser(user.id);
    where.doctorId = doctor?.id ?? '__none__';
  }
  const visits = await prisma.visitNote.findMany({ where, include: visitNoteInclude, orderBy: { createdAt: 'desc' } });
  return shouldHideRawNotes(user, memberRole) ? visits.map((visit) => safeVisitNote(visit)) : visits;
}

export async function listPatientFilesForUser(user: RequestUser, patientId: string) {
  const { patient } = await requirePatientAccess(user, patientId);
  return prisma.medicalFile.findMany({ where: { patientId: patient.id }, include: fileInclude, orderBy: { createdAt: 'desc' } });
}

export async function createMedicalFileForUser(user: RequestUser, patientId: string, file?: UploadedClinicFile) {
  if (!file) throw new ApiError(400, 'A file upload is required', 'FILE_REQUIRED');
  if (!medicalFileUploadRules.allowedMimeTypes.includes(file.mimetype as any)) {
    await fs.unlink(file.path).catch(() => undefined);
    throw new ApiError(400, 'Only approved PDF, image, or text files are allowed', 'UNSUPPORTED_FILE_TYPE');
  }
  const { patient } = await requirePatientAccess(user, patientId, { writeFile: true });
  if (!patient.clinicId) throw new ApiError(400, 'Patient must belong to a clinic before files can be uploaded', 'PATIENT_CLINIC_REQUIRED');
  const saved = await prisma.medicalFile.create({
    data: {
      patientId: patient.id,
      clinicId: patient.clinicId,
      uploadedById: user.id,
      fileName: file.originalname,
      fileUrl: `/uploads/${file.filename}`,
      mimeType: file.mimetype,
      sizeBytes: file.size
    },
    include: fileInclude
  });
  await audit({ userId: user.id, clinicId: patient.clinicId, action: 'patient.file_uploaded', entity: 'MedicalFile', entityId: saved.id, metadata: { patientId, fileName: file.originalname } });
  return saved;
}

export async function deleteMedicalFileForUser(user: RequestUser, fileId: string) {
  const file = await prisma.medicalFile.findUnique({ where: { id: fileId }, include: fileInclude });
  if (!file) throw new ApiError(404, 'File not found', 'FILE_NOT_FOUND');
  if (user.role !== Role.SUPER_ADMIN) {
    const member = await clinicMember(user, file.clinicId);
    const canDelete = file.uploadedById === user.id || member?.role === Role.CLINIC_ADMIN || member?.role === Role.RECEPTIONIST;
    if (!canDelete) throw new ApiError(403, 'You cannot delete this file', 'FILE_DELETE_FORBIDDEN');
  }
  await prisma.medicalFile.delete({ where: { id: file.id } });
  const fileName = path.basename(file.fileUrl);
  await fs.unlink(path.join(env.UPLOAD_DIR, fileName)).catch(() => undefined);
  await audit({ userId: user.id, clinicId: file.clinicId, action: 'patient.file_deleted', entity: 'MedicalFile', entityId: file.id, metadata: { patientId: file.patientId } });
  return file;
}
