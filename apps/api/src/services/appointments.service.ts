import { AppointmentStatus, Prisma, Role } from '@prisma/client';
import bcrypt from 'bcryptjs';
import type { z } from 'zod';
import { appointmentSchema, appointmentSelfSchema, publicAppointmentSchema } from '@clinicops/shared';
import { prisma } from '../db/prisma.js';
import { ApiError } from '../utils/api-error.js';
import { audit } from './audit.service.js';
import { checkInAppointmentQueue } from './queue.service.js';

type RequestUser = NonNullable<Express.Request['user']>;
type AppointmentInput = z.infer<typeof appointmentSchema>;
type AppointmentSelfInput = z.infer<typeof appointmentSelfSchema>;
type PublicAppointmentInput = z.infer<typeof publicAppointmentSchema>;

const activeStatuses: AppointmentStatus[] = [AppointmentStatus.CONFIRMED, AppointmentStatus.CHECKED_IN, AppointmentStatus.IN_CONSULTATION];
const staffRoles: Role[] = [Role.CLINIC_ADMIN, Role.RECEPTIONIST, Role.SUPER_ADMIN];

const appointmentInclude = {
  doctor: { include: { user: { select: { id: true, name: true, email: true, phone: true } } } },
  patient: { include: { user: { select: { id: true, name: true, email: true, phone: true } } } },
  service: true,
  queueToken: true,
  visitNote: true,
  invoice: true
} as const;

function toMinutes(time: string) {
  const [h = 0, m = 0] = time.split(':').map(Number);
  return h * 60 + m;
}

function minutesOfDay(date: Date) {
  return date.getHours() * 60 + date.getMinutes();
}

function dayWindow(date: Date) {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(start.getDate() + 1);
  return { start, end };
}

function dateFromYYYYMMDD(value: string) {
  const [year = 1970, month = 1, day = 1] = value.split('-').map(Number);
  return new Date(year, month - 1, day, 0, 0, 0, 0);
}

export function appointmentsOverlap(a: { startTime: Date; endTime: Date }, b: { startTime: Date; endTime: Date }) {
  return a.startTime < b.endTime && a.endTime > b.startTime;
}

async function serviceDuration(serviceId?: string, fallback = 30) {
  if (!serviceId) return fallback;
  const service = await prisma.service.findUnique({ where: { id: serviceId }, select: { durationMins: true, isActive: true } });
  if (!service || !service.isActive) throw new ApiError(404, 'Service not found or inactive', 'SERVICE_NOT_FOUND');
  return service.durationMins;
}

async function requireClinicMembership(user: RequestUser, clinicId: string, allowedRoles?: Role[]) {
  if (user.role === Role.SUPER_ADMIN) return { role: Role.SUPER_ADMIN };
  const member = await prisma.clinicMember.findUnique({ where: { clinicId_userId: { clinicId, userId: user.id } }, select: { role: true, id: true } });
  if (!member) throw new ApiError(403, 'Clinic access denied', 'CLINIC_ACCESS_DENIED');
  if (allowedRoles && !allowedRoles.includes(member.role)) throw new ApiError(403, 'Clinic role is not allowed for this action', 'CLINIC_ROLE_FORBIDDEN');
  return member;
}

async function validateClinicEntities(clinicId: string, doctorId: string, patientId: string, serviceId?: string) {
  const [clinic, doctor, patient, service] = await Promise.all([
    prisma.clinic.findUnique({ where: { id: clinicId }, select: { id: true, isActive: true, name: true, slug: true } }),
    prisma.doctorProfile.findUnique({ where: { id: doctorId }, include: { user: { select: { id: true, name: true } } } }),
    prisma.patientProfile.findUnique({ where: { id: patientId }, include: { user: { select: { id: true, name: true, email: true, phone: true } } } }),
    serviceId ? prisma.service.findUnique({ where: { id: serviceId } }) : Promise.resolve(null)
  ]);

  if (!clinic || !clinic.isActive) throw new ApiError(404, 'Clinic not found', 'CLINIC_NOT_FOUND');
  if (!doctor || !doctor.isActive || doctor.clinicId !== clinicId) throw new ApiError(404, 'Doctor not found in this clinic', 'DOCTOR_NOT_FOUND');
  if (!patient) throw new ApiError(404, 'Patient not found', 'PATIENT_NOT_FOUND');
  if (patient.clinicId && patient.clinicId !== clinicId) throw new ApiError(400, 'Patient belongs to another clinic', 'PATIENT_CLINIC_MISMATCH');
  if (serviceId && (!service || !service.isActive || service.clinicId !== clinicId)) throw new ApiError(404, 'Service not found in this clinic', 'SERVICE_NOT_FOUND');
  return { clinic, doctor, patient, service };
}

export async function assertAppointmentSlotAvailable(input: { doctorId: string; startTime: Date; endTime: Date; appointmentId?: string }) {
  const doctor = await prisma.doctorProfile.findUnique({ where: { id: input.doctorId }, select: { id: true, isActive: true } });
  if (!doctor || !doctor.isActive) throw new ApiError(404, 'Doctor not found or inactive', 'DOCTOR_NOT_FOUND');

  const day = input.startTime.getDay();
  const availabilities = await prisma.doctorAvailability.findMany({ where: { doctorId: input.doctorId, dayOfWeek: day, isActive: true } });
  if (availabilities.length === 0) throw new ApiError(400, 'Doctor is not available on this day', 'OUTSIDE_AVAILABILITY');

  const start = minutesOfDay(input.startTime);
  const end = minutesOfDay(input.endTime);
  const insideAvailability = availabilities.some((availability) => start >= toMinutes(availability.startTime) && end <= toMinutes(availability.endTime));
  if (!insideAvailability) throw new ApiError(400, 'Appointment is outside doctor availability', 'OUTSIDE_AVAILABILITY');

  const conflict = await prisma.appointment.findFirst({
    where: {
      doctorId: input.doctorId,
      id: input.appointmentId ? { not: input.appointmentId } : undefined,
      status: { in: activeStatuses },
      startTime: { lt: input.endTime },
      endTime: { gt: input.startTime }
    }
  });
  if (conflict) throw new ApiError(409, 'Doctor already has an appointment for this time', 'APPOINTMENT_CONFLICT');
}

export async function generateDoctorSlots(doctorId: string, date: Date | string, durationMins = 30, serviceId?: string) {
  const targetDate = typeof date === 'string' ? dateFromYYYYMMDD(date) : date;
  const duration = await serviceDuration(serviceId, durationMins);
  const doctor = await prisma.doctorProfile.findUnique({ where: { id: doctorId }, select: { id: true, isActive: true } });
  if (!doctor || !doctor.isActive) throw new ApiError(404, 'Doctor not found or inactive', 'DOCTOR_NOT_FOUND');

  const day = targetDate.getDay();
  const { start: dayStart, end: dayEnd } = dayWindow(targetDate);
  const availabilities = await prisma.doctorAvailability.findMany({
    where: { doctorId, dayOfWeek: day, isActive: true },
    orderBy: [{ startTime: 'asc' }]
  });
  if (availabilities.length === 0) return [];

  const existing = await prisma.appointment.findMany({
    where: {
      doctorId,
      status: { in: activeStatuses },
      startTime: { gte: dayStart, lt: dayEnd }
    },
    select: { id: true, startTime: true, endTime: true }
  });

  const slots: { startTime: Date; endTime: Date; available: boolean; reason?: string }[] = [];
  for (const availability of availabilities) {
    for (let cursor = toMinutes(availability.startTime); cursor + duration <= toMinutes(availability.endTime); cursor += availability.slotMins) {
      const startTime = new Date(dayStart.getTime() + cursor * 60_000);
      const endTime = new Date(startTime.getTime() + duration * 60_000);
      const overlaps = existing.some((appointment) => appointmentsOverlap(appointment, { startTime, endTime }));
      slots.push({ startTime, endTime, available: !overlaps, reason: overlaps ? 'Booked' : undefined });
    }
  }

  return slots;
}

export async function publicBookingOptions(clinicSlug: string) {
  const clinic = await prisma.clinic.findUnique({
    where: { slug: clinicSlug },
    select: { id: true, name: true, slug: true, address: true, phone: true, email: true, timezone: true, isActive: true }
  });
  if (!clinic || !clinic.isActive) throw new ApiError(404, 'Clinic not found', 'CLINIC_NOT_FOUND');
  const [doctors, services] = await Promise.all([
    prisma.doctorProfile.findMany({ where: { clinicId: clinic.id, isActive: true }, include: { user: { select: { id: true, name: true, email: true } }, availabilities: { where: { isActive: true }, orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }] } }, orderBy: { createdAt: 'asc' } }),
    prisma.service.findMany({ where: { clinicId: clinic.id, isActive: true }, orderBy: { name: 'asc' } })
  ]);
  return { clinic, doctors, services };
}

async function ensurePatientForPublicBooking(clinicId: string, input: PublicAppointmentInput) {
  const passwordHash = await bcrypt.hash('Password123!', 12);
  const user = await prisma.user.upsert({
    where: { email: input.patientEmail },
    update: { name: input.patientName, phone: input.patientPhone },
    create: { name: input.patientName, email: input.patientEmail, phone: input.patientPhone, role: Role.PATIENT, passwordHash }
  });
  const patient = await prisma.patientProfile.upsert({
    where: { userId: user.id },
    update: { clinicId },
    create: { userId: user.id, clinicId }
  });
  await prisma.clinicMember.upsert({
    where: { clinicId_userId: { clinicId, userId: user.id } },
    update: { role: Role.PATIENT },
    create: { clinicId, userId: user.id, role: Role.PATIENT }
  });
  return patient;
}

async function ensurePatientForUser(user: RequestUser, clinicId: string) {
  if (user.role !== Role.PATIENT) throw new ApiError(403, 'Only patients can use self-booking', 'PATIENT_ONLY');
  const patient = await prisma.patientProfile.upsert({
    where: { userId: user.id },
    update: {},
    create: { userId: user.id, clinicId }
  });
  if (patient.clinicId && patient.clinicId !== clinicId) throw new ApiError(400, 'Patient profile belongs to another clinic', 'PATIENT_CLINIC_MISMATCH');
  if (!patient.clinicId) await prisma.patientProfile.update({ where: { id: patient.id }, data: { clinicId } });
  await prisma.clinicMember.upsert({
    where: { clinicId_userId: { clinicId, userId: user.id } },
    update: { role: Role.PATIENT },
    create: { clinicId, userId: user.id, role: Role.PATIENT }
  });
  return { ...patient, clinicId };
}

export async function listAppointmentsForUser(user: RequestUser, clinicId: string, query: { status?: AppointmentStatus; from?: Date; to?: Date; limit?: number }) {
  const member = await requireClinicMembership(user, clinicId);
  const where: Prisma.AppointmentWhereInput = { clinicId };
  if (query.status) where.status = query.status;
  if (query.from || query.to) where.startTime = { gte: query.from, lt: query.to };

  if (user.role !== Role.SUPER_ADMIN) {
    if (member.role === Role.DOCTOR) {
      const doctor = await prisma.doctorProfile.findUnique({ where: { userId: user.id }, select: { id: true } });
      where.doctorId = doctor?.id ?? '__none__';
    }
    if (member.role === Role.PATIENT) {
      const patient = await prisma.patientProfile.findUnique({ where: { userId: user.id }, select: { id: true } });
      where.patientId = patient?.id ?? '__none__';
    }
  }

  return prisma.appointment.findMany({
    where,
    include: appointmentInclude,
    orderBy: { startTime: 'asc' },
    take: Math.min(query.limit ?? 50, 100)
  });
}

export async function getAppointmentForUser(user: RequestUser, appointmentId: string) {
  const appointment = await prisma.appointment.findUnique({ where: { id: appointmentId }, include: appointmentInclude });
  if (!appointment) throw new ApiError(404, 'Appointment not found', 'APPOINTMENT_NOT_FOUND');
  if (user.role === Role.SUPER_ADMIN) return appointment;

  const member = await prisma.clinicMember.findUnique({ where: { clinicId_userId: { clinicId: appointment.clinicId, userId: user.id } }, select: { role: true } });
  if (!member) throw new ApiError(403, 'Appointment access denied', 'APPOINTMENT_ACCESS_DENIED');
  if (member.role === Role.DOCTOR && appointment.doctor.userId !== user.id) throw new ApiError(403, 'Doctor can only access assigned appointments', 'APPOINTMENT_ACCESS_DENIED');
  if (member.role === Role.PATIENT && appointment.patient.userId !== user.id) throw new ApiError(403, 'Patient can only access own appointments', 'APPOINTMENT_ACCESS_DENIED');
  return appointment;
}

export async function createAppointment(actor: RequestUser, clinicId: string, input: AppointmentInput) {
  const data = appointmentSchema.parse(input);
  const member = await requireClinicMembership(actor, clinicId);
  if (![...staffRoles, Role.PATIENT].includes(member.role)) throw new ApiError(403, 'This role cannot book appointments', 'APPOINTMENT_CREATE_FORBIDDEN');

  const { patient } = await validateClinicEntities(clinicId, data.doctorId, data.patientId, data.serviceId);
  if (member.role === Role.PATIENT && patient.userId !== actor.id) throw new ApiError(403, 'Patients can only book for themselves', 'PATIENT_OWN_RECORDS_ONLY');
  await assertAppointmentSlotAvailable({ doctorId: data.doctorId, startTime: data.startTime, endTime: data.endTime });
  if (!patient.clinicId) await prisma.patientProfile.update({ where: { id: patient.id }, data: { clinicId } });

  const appointment = await prisma.appointment.create({
    data: { ...data, clinicId, status: member.role === Role.PATIENT ? AppointmentStatus.PENDING : AppointmentStatus.CONFIRMED },
    include: appointmentInclude
  });
  await audit({ userId: actor.id, clinicId, action: 'appointment.created', entity: 'Appointment', entityId: appointment.id, metadata: { status: appointment.status } });
  return appointment;
}

export async function createSelfAppointment(actor: RequestUser, clinicId: string, input: AppointmentSelfInput) {
  const data = appointmentSelfSchema.parse(input);
  const patient = await ensurePatientForUser(actor, clinicId);
  const duration = await serviceDuration(data.serviceId, 30);
  const endTime = new Date(data.startTime.getTime() + duration * 60_000);
  return createAppointment(actor, clinicId, { doctorId: data.doctorId, patientId: patient.id, serviceId: data.serviceId, startTime: data.startTime, endTime, reason: data.reason });
}

export async function createPublicAppointment(clinicSlug: string, input: PublicAppointmentInput) {
  const data = publicAppointmentSchema.parse(input);
  const clinic = await prisma.clinic.findUnique({ where: { slug: clinicSlug }, select: { id: true, isActive: true } });
  if (!clinic || !clinic.isActive) throw new ApiError(404, 'Clinic not found', 'CLINIC_NOT_FOUND');
  const patient = await ensurePatientForPublicBooking(clinic.id, data);
  const duration = await serviceDuration(data.serviceId, 30);
  const endTime = new Date(data.startTime.getTime() + duration * 60_000);
  await validateClinicEntities(clinic.id, data.doctorId, patient.id, data.serviceId);
  await assertAppointmentSlotAvailable({ doctorId: data.doctorId, startTime: data.startTime, endTime });
  const appointment = await prisma.appointment.create({
    data: { clinicId: clinic.id, doctorId: data.doctorId, patientId: patient.id, serviceId: data.serviceId, startTime: data.startTime, endTime, reason: data.reason, status: AppointmentStatus.PENDING },
    include: appointmentInclude
  });
  await audit({ clinicId: clinic.id, userId: patient.userId, action: 'appointment.public_requested', entity: 'Appointment', entityId: appointment.id, metadata: { email: data.patientEmail } });
  return appointment;
}

export async function updateAppointmentStatus(actor: RequestUser, appointmentId: string, input: { status: AppointmentStatus; cancellationReason?: string }) {
  const appointment = await getAppointmentForUser(actor, appointmentId);
  if (appointment.status === AppointmentStatus.COMPLETED && input.status !== AppointmentStatus.COMPLETED) {
    throw new ApiError(400, 'Completed appointments cannot be reopened through status endpoint', 'INVALID_STATUS_TRANSITION');
  }

  const member = actor.role === Role.SUPER_ADMIN
    ? { role: Role.SUPER_ADMIN }
    : await prisma.clinicMember.findUniqueOrThrow({ where: { clinicId_userId: { clinicId: appointment.clinicId, userId: actor.id } }, select: { role: true } });

  if (member.role === Role.PATIENT) {
    if (appointment.patient.userId !== actor.id) throw new ApiError(403, 'Patients can only cancel their own appointments', 'PATIENT_OWN_RECORDS_ONLY');
    if (input.status !== AppointmentStatus.CANCELLED) throw new ApiError(403, 'Patients can only cancel appointments', 'PATIENT_STATUS_FORBIDDEN');
    if (appointment.startTime <= new Date()) throw new ApiError(400, 'Past appointments cannot be cancelled by patient', 'PAST_APPOINTMENT_LOCKED');
  }

  if (member.role === Role.DOCTOR && ![AppointmentStatus.IN_CONSULTATION, AppointmentStatus.COMPLETED].includes(input.status)) {
    throw new ApiError(403, 'Doctors can only move assigned appointments into consultation or completed', 'DOCTOR_STATUS_FORBIDDEN');
  }

  if ([Role.CLINIC_ADMIN, Role.RECEPTIONIST, Role.SUPER_ADMIN].includes(member.role) && input.status === AppointmentStatus.COMPLETED) {
    throw new ApiError(403, 'Complete an appointment from the consultation workflow', 'COMPLETE_FROM_CONSULTATION_ONLY');
  }

  if ([Role.CLINIC_ADMIN, Role.RECEPTIONIST, Role.SUPER_ADMIN].includes(member.role) && input.status === AppointmentStatus.CHECKED_IN) {
    await checkInAppointmentQueue(actor, appointment.clinicId, appointment.id);
    return getAppointmentForUser(actor, appointment.id);
  }

  const updated = await prisma.appointment.update({
    where: { id: appointment.id },
    data: { status: input.status, cancellationReason: input.cancellationReason },
    include: appointmentInclude
  });
  await audit({ userId: actor.id, clinicId: appointment.clinicId, action: 'appointment.status_updated', entity: 'Appointment', entityId: appointment.id, metadata: { from: appointment.status, to: input.status } });
  return updated;
}

export async function rescheduleAppointment(actor: RequestUser, appointmentId: string, data: { startTime: Date; endTime: Date }) {
  const appointment = await getAppointmentForUser(actor, appointmentId);
  if ([AppointmentStatus.COMPLETED, AppointmentStatus.CANCELLED, AppointmentStatus.NO_SHOW].includes(appointment.status)) {
    throw new ApiError(400, 'This appointment status cannot be rescheduled', 'INVALID_STATUS_TRANSITION');
  }
  const member = actor.role === Role.SUPER_ADMIN
    ? { role: Role.SUPER_ADMIN }
    : await prisma.clinicMember.findUniqueOrThrow({ where: { clinicId_userId: { clinicId: appointment.clinicId, userId: actor.id } }, select: { role: true } });
  if (![Role.SUPER_ADMIN, Role.CLINIC_ADMIN, Role.RECEPTIONIST, Role.PATIENT].includes(member.role)) throw new ApiError(403, 'Role cannot reschedule appointments', 'RESCHEDULE_FORBIDDEN');
  if (member.role === Role.PATIENT && appointment.patient.userId !== actor.id) throw new ApiError(403, 'Patients can only reschedule own appointments', 'PATIENT_OWN_RECORDS_ONLY');
  if (member.role === Role.PATIENT && appointment.startTime <= new Date()) throw new ApiError(400, 'Past appointments cannot be rescheduled by patient', 'PAST_APPOINTMENT_LOCKED');

  await assertAppointmentSlotAvailable({ doctorId: appointment.doctorId, startTime: data.startTime, endTime: data.endTime, appointmentId: appointment.id });
  const updated = await prisma.appointment.update({ where: { id: appointment.id }, data: { startTime: data.startTime, endTime: data.endTime, status: member.role === Role.PATIENT ? AppointmentStatus.PENDING : appointment.status }, include: appointmentInclude });
  await audit({ userId: actor.id, clinicId: appointment.clinicId, action: 'appointment.rescheduled', entity: 'Appointment', entityId: appointment.id, metadata: { startTime: data.startTime } });
  return updated;
}

export async function deleteAppointment(actor: RequestUser, appointmentId: string) {
  const appointment = await getAppointmentForUser(actor, appointmentId);
  const member = actor.role === Role.SUPER_ADMIN
    ? { role: Role.SUPER_ADMIN }
    : await prisma.clinicMember.findUniqueOrThrow({ where: { clinicId_userId: { clinicId: appointment.clinicId, userId: actor.id } }, select: { role: true } });
  if (![Role.SUPER_ADMIN, Role.CLINIC_ADMIN, Role.RECEPTIONIST].includes(member.role)) throw new ApiError(403, 'Role cannot delete appointments', 'APPOINTMENT_DELETE_FORBIDDEN');
  if (appointment.status === AppointmentStatus.COMPLETED) throw new ApiError(400, 'Completed appointments cannot be deleted', 'COMPLETED_APPOINTMENT_LOCKED');
  await prisma.appointment.delete({ where: { id: appointment.id } });
  await audit({ userId: actor.id, clinicId: appointment.clinicId, action: 'appointment.deleted', entity: 'Appointment', entityId: appointment.id });
  return { deleted: true };
}
