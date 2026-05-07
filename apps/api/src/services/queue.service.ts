import { AppointmentStatus, Prisma, QueueStatus, Role } from '@prisma/client';
import bcrypt from 'bcryptjs';
import type { z } from 'zod';
import { queueCreateSchema, queueListQuerySchema } from '@clinicops/shared';
import { prisma } from '../db/prisma.js';
import { ApiError } from '../utils/api-error.js';
import { getSocketServer } from '../socket.js';
import { audit } from './audit.service.js';

type RequestUser = NonNullable<Express.Request['user']>;
type QueueCreateInput = z.infer<typeof queueCreateSchema>;
type QueueListQuery = z.infer<typeof queueListQuerySchema>;

type QueueEventName = 'queue:updated' | 'queue:token-called' | 'queue:token-completed' | 'appointment:checked-in';

const staffRoles: Role[] = [Role.SUPER_ADMIN, Role.CLINIC_ADMIN, Role.RECEPTIONIST];
const queueStaffRoles: Role[] = [Role.SUPER_ADMIN, Role.CLINIC_ADMIN, Role.RECEPTIONIST, Role.DOCTOR];
const activeQueueStatuses: QueueStatus[] = [QueueStatus.WAITING, QueueStatus.CALLED, QueueStatus.IN_CONSULTATION, QueueStatus.SKIPPED];

export const queueTokenInclude = {
  appointment: {
    include: {
      patient: { include: { user: { select: { id: true, name: true, email: true, phone: true } } } },
      doctor: { include: { user: { select: { id: true, name: true, email: true, phone: true } } } },
      service: true
    }
  }
} satisfies Prisma.QueueTokenInclude;

function emitQueueEvent(clinicId: string, event: QueueEventName, payload: unknown) {
  const io = getSocketServer();
  io?.to(clinicId).emit(event, payload);
  if (event !== 'queue:updated') io?.to(clinicId).emit('queue:updated', payload);
}

function startOfLocalDay(date: Date) {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  return start;
}

function dateFromQuery(date?: string) {
  if (!date) return startOfLocalDay(new Date());
  const [year = 1970, month = 1, day = 1] = date.split('-').map(Number);
  return new Date(year, month - 1, day, 0, 0, 0, 0);
}

async function serviceDuration(serviceId?: string, fallback = 30) {
  if (!serviceId) return fallback;
  const service = await prisma.service.findUnique({ where: { id: serviceId }, select: { durationMins: true, isActive: true } });
  if (!service || !service.isActive) throw new ApiError(404, 'Service not found or inactive', 'SERVICE_NOT_FOUND');
  return service.durationMins;
}

async function requireClinicMembership(user: RequestUser, clinicId: string, allowedRoles?: Role[]) {
  const clinic = await prisma.clinic.findUnique({ where: { id: clinicId }, select: { id: true, isActive: true } });
  if (!clinic || !clinic.isActive) throw new ApiError(404, 'Clinic not found', 'CLINIC_NOT_FOUND');

  if (user.role === Role.SUPER_ADMIN) return { role: Role.SUPER_ADMIN };
  const member = await prisma.clinicMember.findUnique({
    where: { clinicId_userId: { clinicId, userId: user.id } },
    select: { id: true, role: true }
  });
  if (!member) throw new ApiError(403, 'Clinic access denied', 'CLINIC_ACCESS_DENIED');
  if (allowedRoles && !allowedRoles.includes(member.role)) throw new ApiError(403, 'Clinic role is not allowed for this queue action', 'CLINIC_ROLE_FORBIDDEN');
  return member;
}

async function requireTokenAccess(user: RequestUser, queueTokenId: string, allowedRoles = queueStaffRoles) {
  const token = await prisma.queueToken.findUnique({ where: { id: queueTokenId }, include: queueTokenInclude });
  if (!token) throw new ApiError(404, 'Queue token not found', 'QUEUE_TOKEN_NOT_FOUND');
  const member = await requireClinicMembership(user, token.clinicId, allowedRoles);

  if (user.role !== Role.SUPER_ADMIN && member.role === Role.DOCTOR) {
    const doctor = await prisma.doctorProfile.findUnique({ where: { userId: user.id }, select: { id: true } });
    if (!token.appointment || token.appointment.doctorId !== doctor?.id) {
      throw new ApiError(403, 'Doctors can only manage queue tokens for assigned patients', 'QUEUE_DOCTOR_SCOPE_DENIED');
    }
  }

  if (user.role !== Role.SUPER_ADMIN && member.role === Role.PATIENT) {
    if (!token.appointment || token.appointment.patient.userId !== user.id) {
      throw new ApiError(403, 'Patients can only view their own queue status', 'QUEUE_PATIENT_SCOPE_DENIED');
    }
  }

  return { token, role: user.role === Role.SUPER_ADMIN ? Role.SUPER_ADMIN : member.role };
}

async function nextTokenNumber(clinicId: string) {
  const dayStart = startOfLocalDay(new Date());
  const dayEnd = new Date(dayStart);
  dayEnd.setDate(dayStart.getDate() + 1);
  const count = await prisma.queueToken.count({ where: { clinicId, createdAt: { gte: dayStart, lt: dayEnd } } });
  return `Q${String(count + 1).padStart(3, '0')}`;
}

async function ensurePatient(clinicId: string, input: QueueCreateInput) {
  if (input.patientId) {
    const patient = await prisma.patientProfile.findUnique({ where: { id: input.patientId }, include: { user: true } });
    if (!patient) throw new ApiError(404, 'Patient not found', 'PATIENT_NOT_FOUND');
    if (patient.clinicId && patient.clinicId !== clinicId) throw new ApiError(400, 'Patient belongs to another clinic', 'PATIENT_CLINIC_MISMATCH');
    if (!patient.clinicId) await prisma.patientProfile.update({ where: { id: patient.id }, data: { clinicId } });
    await prisma.clinicMember.upsert({
      where: { clinicId_userId: { clinicId, userId: patient.userId } },
      update: { role: Role.PATIENT },
      create: { clinicId, userId: patient.userId, role: Role.PATIENT }
    });
    return patient;
  }

  if (!input.patientName || !input.patientEmail) {
    throw new ApiError(400, 'Walk-ins require patientName and patientEmail when patientId is not provided', 'WALK_IN_PATIENT_REQUIRED');
  }

  const user = await prisma.user.upsert({
    where: { email: input.patientEmail },
    update: { name: input.patientName, phone: input.patientPhone },
    create: {
      name: input.patientName,
      email: input.patientEmail,
      phone: input.patientPhone,
      role: Role.PATIENT,
      passwordHash: await bcrypt.hash('Password123!', 12)
    }
  });
  const existingPatient = await prisma.patientProfile.findUnique({ where: { userId: user.id } });
  if (existingPatient?.clinicId && existingPatient.clinicId !== clinicId) {
    throw new ApiError(400, 'Patient email belongs to another clinic profile', 'PATIENT_CLINIC_MISMATCH');
  }
  const patient = existingPatient
    ? await prisma.patientProfile.update({ where: { id: existingPatient.id }, data: { clinicId } })
    : await prisma.patientProfile.create({ data: { userId: user.id, clinicId } });
  await prisma.clinicMember.upsert({
    where: { clinicId_userId: { clinicId, userId: user.id } },
    update: { role: Role.PATIENT },
    create: { clinicId, userId: user.id, role: Role.PATIENT }
  });
  return patient;
}

async function validateDoctorAndService(clinicId: string, doctorId?: string, serviceId?: string) {
  if (!doctorId) throw new ApiError(400, 'doctorId is required for walk-ins', 'DOCTOR_REQUIRED');
  const doctor = await prisma.doctorProfile.findUnique({ where: { id: doctorId }, select: { id: true, clinicId: true, isActive: true } });
  if (!doctor || doctor.clinicId !== clinicId || !doctor.isActive) throw new ApiError(404, 'Doctor not found in this clinic', 'DOCTOR_NOT_FOUND');
  if (serviceId) {
    const service = await prisma.service.findUnique({ where: { id: serviceId }, select: { id: true, clinicId: true, isActive: true } });
    if (!service || service.clinicId !== clinicId || !service.isActive) throw new ApiError(404, 'Service not found in this clinic', 'SERVICE_NOT_FOUND');
  }
  return doctor;
}

export async function listQueueForUser(user: RequestUser, clinicId: string, rawQuery: Partial<QueueListQuery>) {
  const query = queueListQuerySchema.parse(rawQuery);
  const member = await requireClinicMembership(user, clinicId);
  const dayStart = dateFromQuery(query.date);
  const dayEnd = new Date(dayStart);
  dayEnd.setDate(dayStart.getDate() + 1);

  const where: Prisma.QueueTokenWhereInput = {
    clinicId,
    createdAt: { gte: dayStart, lt: dayEnd }
  };
  if (query.status) where.status = query.status;
  if (!query.includeCompleted && !query.status) where.status = { in: activeQueueStatuses };

  if (user.role !== Role.SUPER_ADMIN && member.role === Role.DOCTOR) {
    const doctor = await prisma.doctorProfile.findUnique({ where: { userId: user.id }, select: { id: true } });
    where.appointment = { doctorId: doctor?.id ?? '__none__' };
  }
  if (user.role !== Role.SUPER_ADMIN && member.role === Role.PATIENT) {
    const patient = await prisma.patientProfile.findUnique({ where: { userId: user.id }, select: { id: true } });
    where.appointment = { patientId: patient?.id ?? '__none__' };
  }

  return prisma.queueToken.findMany({
    where,
    include: queueTokenInclude,
    orderBy: [{ status: 'asc' }, { createdAt: 'asc' }],
    take: query.limit
  });
}

export async function checkInAppointmentQueue(actor: RequestUser, clinicId: string, appointmentId: string) {
  await requireClinicMembership(actor, clinicId, staffRoles);
  const appointment = await prisma.appointment.findUnique({ where: { id: appointmentId }, include: { queueToken: true, patient: { include: { user: { select: { id: true, name: true, email: true, phone: true } } } }, doctor: { include: { user: { select: { id: true, name: true, email: true, phone: true } } } }, service: true } });
  if (!appointment || appointment.clinicId !== clinicId) throw new ApiError(404, 'Appointment not found in this clinic', 'APPOINTMENT_NOT_FOUND');
  if ([AppointmentStatus.COMPLETED, AppointmentStatus.CANCELLED, AppointmentStatus.NO_SHOW].includes(appointment.status)) {
    throw new ApiError(400, 'This appointment cannot be checked in', 'INVALID_CHECK_IN_STATUS');
  }
  if (appointment.queueToken && ![QueueStatus.CANCELLED, QueueStatus.COMPLETED].includes(appointment.queueToken.status)) {
    return prisma.queueToken.findUniqueOrThrow({ where: { id: appointment.queueToken.id }, include: queueTokenInclude });
  }

  const tokenNumber = await nextTokenNumber(clinicId);
  const token = await prisma.$transaction(async (tx) => {
    await tx.appointment.update({ where: { id: appointment.id }, data: { status: AppointmentStatus.CHECKED_IN } });
    return tx.queueToken.create({ data: { clinicId, appointmentId: appointment.id, tokenNumber }, include: queueTokenInclude });
  });
  await audit({ userId: actor.id, clinicId, action: 'queue.appointment_checked_in', entity: 'QueueToken', entityId: token.id, metadata: { appointmentId } });
  emitQueueEvent(clinicId, 'appointment:checked-in', token);
  return token;
}

export async function createQueueToken(actor: RequestUser, clinicId: string, input: QueueCreateInput) {
  const data = queueCreateSchema.parse(input);
  await requireClinicMembership(actor, clinicId, staffRoles);

  if (data.appointmentId) {
    return checkInAppointmentQueue(actor, clinicId, data.appointmentId);
  }

  await validateDoctorAndService(clinicId, data.doctorId, data.serviceId);
  const patient = await ensurePatient(clinicId, data);
  const duration = await serviceDuration(data.serviceId, 30);
  const startTime = new Date();
  const endTime = new Date(startTime.getTime() + duration * 60_000);
  const tokenNumber = await nextTokenNumber(clinicId);

  const token = await prisma.$transaction(async (tx) => {
    const appointment = await tx.appointment.create({
      data: {
        clinicId,
        doctorId: data.doctorId!,
        patientId: patient.id,
        serviceId: data.serviceId,
        startTime,
        endTime,
        reason: data.reason ?? 'Walk-in visit',
        status: AppointmentStatus.CHECKED_IN
      }
    });
    return tx.queueToken.create({ data: { clinicId, appointmentId: appointment.id, tokenNumber }, include: queueTokenInclude });
  });

  await audit({ userId: actor.id, clinicId, action: 'queue.walk_in_created', entity: 'QueueToken', entityId: token.id, metadata: { appointmentId: token.appointmentId } });
  emitQueueEvent(clinicId, 'appointment:checked-in', token);
  return token;
}

function assertTransition(from: QueueStatus, to: QueueStatus) {
  if (from === to) return;
  const allowed: Record<QueueStatus, QueueStatus[]> = {
    WAITING: [QueueStatus.CALLED, QueueStatus.SKIPPED, QueueStatus.CANCELLED],
    CALLED: [QueueStatus.WAITING, QueueStatus.IN_CONSULTATION, QueueStatus.SKIPPED, QueueStatus.CANCELLED],
    IN_CONSULTATION: [QueueStatus.COMPLETED, QueueStatus.CANCELLED],
    COMPLETED: [],
    SKIPPED: [QueueStatus.WAITING, QueueStatus.CALLED, QueueStatus.CANCELLED],
    CANCELLED: []
  };
  if (!allowed[from].includes(to)) {
    throw new ApiError(400, `Cannot move queue token from ${from} to ${to}`, 'INVALID_QUEUE_TRANSITION');
  }
}

export async function updateQueueStatus(actor: RequestUser, queueTokenId: string, status: QueueStatus) {
  const { token } = await requireTokenAccess(actor, queueTokenId);
  assertTransition(token.status, status);

  const updated = await prisma.$transaction(async (tx) => {
    const queueToken = await tx.queueToken.update({
      where: { id: token.id },
      data: {
        status,
        calledAt: status === QueueStatus.CALLED ? new Date() : token.calledAt,
        completedAt: status === QueueStatus.COMPLETED ? new Date() : token.completedAt
      },
      include: queueTokenInclude
    });
    if (token.appointmentId && status === QueueStatus.IN_CONSULTATION) {
      await tx.appointment.update({ where: { id: token.appointmentId }, data: { status: AppointmentStatus.IN_CONSULTATION } });
    }
    if (token.appointmentId && status === QueueStatus.CANCELLED) {
      await tx.appointment.update({ where: { id: token.appointmentId }, data: { status: AppointmentStatus.CANCELLED, cancellationReason: 'Cancelled from queue board' } });
    }
    return queueToken;
  });

  await audit({ userId: actor.id, clinicId: updated.clinicId, action: 'queue.status_updated', entity: 'QueueToken', entityId: updated.id, metadata: { from: token.status, to: status } });
  emitQueueEvent(updated.clinicId, status === QueueStatus.COMPLETED ? 'queue:token-completed' : 'queue:updated', updated);
  return updated;
}

export async function callQueueToken(actor: RequestUser, queueTokenId: string) {
  const { token } = await requireTokenAccess(actor, queueTokenId);
  if (![QueueStatus.WAITING, QueueStatus.SKIPPED].includes(token.status)) {
    throw new ApiError(400, 'Only waiting or skipped tokens can be called', 'INVALID_QUEUE_TRANSITION');
  }
  const updated = await prisma.queueToken.update({ where: { id: token.id }, data: { status: QueueStatus.CALLED, calledAt: new Date() }, include: queueTokenInclude });
  await audit({ userId: actor.id, clinicId: updated.clinicId, action: 'queue.token_called', entity: 'QueueToken', entityId: updated.id });
  emitQueueEvent(updated.clinicId, 'queue:token-called', updated);
  return updated;
}

export async function startQueueConsultation(actor: RequestUser, queueTokenId: string) {
  return updateQueueStatus(actor, queueTokenId, QueueStatus.IN_CONSULTATION);
}

export async function completeQueueToken(actor: RequestUser, queueTokenId: string) {
  return updateQueueStatus(actor, queueTokenId, QueueStatus.COMPLETED);
}
