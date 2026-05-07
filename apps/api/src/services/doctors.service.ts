import { Role } from '@prisma/client';
import bcrypt from 'bcryptjs';
import type { z } from 'zod';
import { availabilitySchema, availabilityUpdateSchema, doctorSchema, doctorUpdateSchema, serviceSchema } from '@clinicops/shared';
import { prisma } from '../db/prisma.js';
import { ApiError } from '../utils/api-error.js';
import { audit } from './audit.service.js';

export type DoctorCreateInput = z.infer<typeof doctorSchema>;
export type DoctorUpdateInput = z.infer<typeof doctorUpdateSchema>;
export type ServiceInput = z.infer<typeof serviceSchema>;
export type AvailabilityInput = z.infer<typeof availabilitySchema>;

type AuthUser = NonNullable<Express.Request['user']>;

const safeUserSelect = {
  id: true,
  name: true,
  email: true,
  phone: true,
  role: true,
  isActive: true,
  createdAt: true
} as const;

const doctorInclude = {
  user: { select: safeUserSelect },
  availabilities: { orderBy: [{ dayOfWeek: 'asc' as const }, { startTime: 'asc' as const }] },
  clinic: { select: { id: true, name: true, slug: true, timezone: true } },
  _count: { select: { appointments: true, visitNotes: true } }
} as const;

function minutes(time: string) {
  const [hours, mins] = time.split(':').map(Number);
  return hours * 60 + mins;
}

function overlaps(aStart: string, aEnd: string, bStart: string, bEnd: string) {
  return minutes(aStart) < minutes(bEnd) && minutes(aEnd) > minutes(bStart);
}

async function getClinicRole(user: AuthUser, clinicId: string) {
  if (user.role === Role.SUPER_ADMIN) return Role.SUPER_ADMIN;
  const member = await prisma.clinicMember.findUnique({
    where: { clinicId_userId: { clinicId, userId: user.id } },
    select: { role: true }
  });
  if (!member) throw new ApiError(403, 'Clinic access denied', 'CLINIC_ACCESS_DENIED');
  return member.role;
}

async function getDoctorOrThrow(doctorId: string) {
  const doctor = await prisma.doctorProfile.findUnique({
    where: { id: doctorId },
    include: doctorInclude
  });
  if (!doctor) throw new ApiError(404, 'Doctor not found', 'DOCTOR_NOT_FOUND');
  return doctor;
}

export async function assertCanManageDoctor(user: AuthUser, doctorId: string) {
  const doctor = await prisma.doctorProfile.findUnique({ where: { id: doctorId }, select: { id: true, clinicId: true, userId: true } });
  if (!doctor) throw new ApiError(404, 'Doctor not found', 'DOCTOR_NOT_FOUND');
  if (user.role === Role.SUPER_ADMIN || doctor.userId === user.id) return doctor;
  const role = await getClinicRole(user, doctor.clinicId);
  if (role !== Role.CLINIC_ADMIN) throw new ApiError(403, 'Only clinic admins or the assigned doctor can manage this profile', 'DOCTOR_FORBIDDEN');
  return doctor;
}

export async function assertCanViewDoctor(user: AuthUser, doctorId: string) {
  const doctor = await prisma.doctorProfile.findUnique({ where: { id: doctorId }, select: { id: true, clinicId: true, userId: true } });
  if (!doctor) throw new ApiError(404, 'Doctor not found', 'DOCTOR_NOT_FOUND');
  if (user.role === Role.SUPER_ADMIN || doctor.userId === user.id) return doctor;
  const role = await getClinicRole(user, doctor.clinicId);
  if (![Role.CLINIC_ADMIN, Role.RECEPTIONIST, Role.DOCTOR].includes(role)) {
    throw new ApiError(403, 'You do not have permission to view this doctor profile', 'DOCTOR_FORBIDDEN');
  }
  return doctor;
}

export async function listDoctors(clinicId: string, options: { includeInactive?: boolean; query?: string } = {}) {
  return prisma.doctorProfile.findMany({
    where: {
      clinicId,
      isActive: options.includeInactive ? undefined : true,
      OR: options.query
        ? [
            { user: { name: { contains: options.query, mode: 'insensitive' } } },
            { user: { email: { contains: options.query, mode: 'insensitive' } } },
            { specialization: { contains: options.query, mode: 'insensitive' } }
          ]
        : undefined
    },
    orderBy: [{ isActive: 'desc' }, { createdAt: 'desc' }],
    include: doctorInclude
  });
}

export async function createDoctor(actorId: string, clinicId: string, input: DoctorCreateInput) {
  const data = doctorSchema.parse(input);
  const clinic = await prisma.clinic.findUnique({ where: { id: clinicId }, select: { id: true, isActive: true } });
  if (!clinic || !clinic.isActive) throw new ApiError(404, 'Clinic not found', 'CLINIC_NOT_FOUND');

  const existingUser = await prisma.user.findUnique({
    where: { email: data.email },
    include: { doctorProfile: true }
  });
  if (existingUser?.role === Role.SUPER_ADMIN) throw new ApiError(400, 'Super admins cannot be converted into doctors', 'INVALID_DOCTOR_USER');
  if (existingUser?.doctorProfile) {
    throw new ApiError(409, 'That user already has a doctor profile', 'DOCTOR_PROFILE_EXISTS', { doctorId: existingUser.doctorProfile.id });
  }

  const result = await prisma.$transaction(async (tx) => {
    const user = existingUser
      ? await tx.user.update({ where: { id: existingUser.id }, data: { name: data.name, phone: data.phone, role: Role.DOCTOR } })
      : await tx.user.create({
          data: {
            name: data.name,
            email: data.email,
            phone: data.phone,
            role: Role.DOCTOR,
            passwordHash: await bcrypt.hash('Password123!', 12)
          }
        });

    const doctor = await tx.doctorProfile.create({
      data: {
        userId: user.id,
        clinicId,
        specialization: data.specialization,
        bio: data.bio,
        consultationFee: data.consultationFee
      },
      include: doctorInclude
    });

    await tx.clinicMember.upsert({
      where: { clinicId_userId: { clinicId, userId: user.id } },
      update: { role: Role.DOCTOR },
      create: { clinicId, userId: user.id, role: Role.DOCTOR }
    });

    return doctor;
  });

  await audit({ userId: actorId, clinicId, action: 'doctor.created', entity: 'DoctorProfile', entityId: result.id, metadata: { email: data.email } });
  return result;
}

export async function getDoctor(user: AuthUser, doctorId: string) {
  await assertCanViewDoctor(user, doctorId);
  return getDoctorOrThrow(doctorId);
}

export async function updateDoctor(user: AuthUser, doctorId: string, input: DoctorUpdateInput) {
  const scoped = await assertCanManageDoctor(user, doctorId);
  const data = doctorUpdateSchema.parse(input);
  const userData: { name?: string; phone?: string | null } = {};
  const profileData: { specialization?: string; bio?: string | null; consultationFee?: number; isActive?: boolean } = {};

  if (data.name !== undefined) userData.name = data.name;
  if (data.phone !== undefined) userData.phone = data.phone;
  if (data.specialization !== undefined) profileData.specialization = data.specialization;
  if (data.bio !== undefined) profileData.bio = data.bio;
  if (data.consultationFee !== undefined) profileData.consultationFee = data.consultationFee;
  if (data.isActive !== undefined) profileData.isActive = data.isActive;

  const doctor = await prisma.$transaction(async (tx) => {
    const current = await tx.doctorProfile.findUniqueOrThrow({ where: { id: doctorId }, select: { userId: true } });
    if (Object.keys(userData).length > 0) await tx.user.update({ where: { id: current.userId }, data: userData });
    return tx.doctorProfile.update({ where: { id: doctorId }, data: profileData, include: doctorInclude });
  });

  await audit({ userId: user.id, clinicId: scoped.clinicId, action: 'doctor.updated', entity: 'DoctorProfile', entityId: doctorId, metadata: data });
  return doctor;
}

export async function deactivateDoctor(user: AuthUser, doctorId: string) {
  const scoped = await assertCanManageDoctor(user, doctorId);
  const role = await getClinicRole(user, scoped.clinicId);
  if (user.role !== Role.SUPER_ADMIN && role !== Role.CLINIC_ADMIN) {
    throw new ApiError(403, 'Only clinic admins can deactivate doctors', 'DOCTOR_DEACTIVATE_FORBIDDEN');
  }
  const doctor = await prisma.doctorProfile.update({ where: { id: doctorId }, data: { isActive: false }, include: doctorInclude });
  await audit({ userId: user.id, clinicId: scoped.clinicId, action: 'doctor.deactivated', entity: 'DoctorProfile', entityId: doctorId });
  return doctor;
}

export async function listServices(clinicId: string, includeInactive = false) {
  return prisma.service.findMany({
    where: { clinicId, isActive: includeInactive ? undefined : true },
    orderBy: [{ isActive: 'desc' }, { name: 'asc' }]
  });
}

export async function createService(actorId: string, clinicId: string, input: ServiceInput) {
  const data = serviceSchema.parse(input);
  const duplicate = await prisma.service.findFirst({ where: { clinicId, name: { equals: data.name, mode: 'insensitive' }, isActive: true } });
  if (duplicate) throw new ApiError(409, 'An active service with this name already exists', 'SERVICE_NAME_EXISTS');
  const service = await prisma.service.create({ data: { ...data, clinicId } });
  await audit({ userId: actorId, clinicId, action: 'service.created', entity: 'Service', entityId: service.id, metadata: { name: service.name } });
  return service;
}

export async function updateService(actorId: string, clinicId: string, serviceId: string, input: Partial<ServiceInput>) {
  const data = serviceSchema.partial().parse(input);
  const service = await prisma.service.findFirst({ where: { id: serviceId, clinicId } });
  if (!service) throw new ApiError(404, 'Service not found', 'SERVICE_NOT_FOUND');
  if (data.name) {
    const duplicate = await prisma.service.findFirst({ where: { clinicId, id: { not: serviceId }, name: { equals: data.name, mode: 'insensitive' }, isActive: true } });
    if (duplicate) throw new ApiError(409, 'An active service with this name already exists', 'SERVICE_NAME_EXISTS');
  }
  const updated = await prisma.service.update({ where: { id: serviceId }, data });
  await audit({ userId: actorId, clinicId, action: 'service.updated', entity: 'Service', entityId: serviceId, metadata: data });
  return updated;
}

export async function deactivateService(actorId: string, clinicId: string, serviceId: string) {
  const service = await prisma.service.findFirst({ where: { id: serviceId, clinicId } });
  if (!service) throw new ApiError(404, 'Service not found', 'SERVICE_NOT_FOUND');
  const updated = await prisma.service.update({ where: { id: serviceId }, data: { isActive: false } });
  await audit({ userId: actorId, clinicId, action: 'service.deactivated', entity: 'Service', entityId: serviceId });
  return updated;
}

async function assertAvailabilityDoesNotOverlap(doctorId: string, input: AvailabilityInput, availabilityId?: string) {
  if (input.isActive === false) return;
  const conflicts = await prisma.doctorAvailability.findMany({
    where: {
      doctorId,
      dayOfWeek: input.dayOfWeek,
      isActive: true,
      id: availabilityId ? { not: availabilityId } : undefined
    }
  });
  const conflict = conflicts.find((row) => overlaps(input.startTime, input.endTime, row.startTime, row.endTime));
  if (conflict) throw new ApiError(409, 'Availability overlaps an existing active block', 'AVAILABILITY_OVERLAP', { conflictId: conflict.id });
}

export async function listAvailability(user: AuthUser, doctorId: string) {
  await assertCanViewDoctor(user, doctorId);
  return prisma.doctorAvailability.findMany({
    where: { doctorId },
    orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }]
  });
}

export async function createAvailability(user: AuthUser, doctorId: string, input: AvailabilityInput) {
  const scoped = await assertCanManageDoctor(user, doctorId);
  const data = availabilitySchema.parse(input);
  await assertAvailabilityDoesNotOverlap(doctorId, data);
  const availability = await prisma.doctorAvailability.create({ data: { ...data, doctorId } });
  await audit({ userId: user.id, clinicId: scoped.clinicId, action: 'doctor.availability.created', entity: 'DoctorAvailability', entityId: availability.id, metadata: data });
  return availability;
}

export async function updateAvailability(user: AuthUser, doctorId: string, availabilityId: string, input: Partial<AvailabilityInput>) {
  const scoped = await assertCanManageDoctor(user, doctorId);
  const current = await prisma.doctorAvailability.findFirst({ where: { id: availabilityId, doctorId } });
  if (!current) throw new ApiError(404, 'Availability block not found', 'AVAILABILITY_NOT_FOUND');
  const data = availabilityUpdateSchema.parse(input);
  const merged = availabilitySchema.parse({ ...current, ...data });
  await assertAvailabilityDoesNotOverlap(doctorId, merged, availabilityId);
  const updated = await prisma.doctorAvailability.update({ where: { id: availabilityId }, data });
  await audit({ userId: user.id, clinicId: scoped.clinicId, action: 'doctor.availability.updated', entity: 'DoctorAvailability', entityId: availabilityId, metadata: data });
  return updated;
}

export async function deleteAvailability(user: AuthUser, doctorId: string, availabilityId: string) {
  const scoped = await assertCanManageDoctor(user, doctorId);
  const current = await prisma.doctorAvailability.findFirst({ where: { id: availabilityId, doctorId } });
  if (!current) throw new ApiError(404, 'Availability block not found', 'AVAILABILITY_NOT_FOUND');
  await prisma.doctorAvailability.delete({ where: { id: availabilityId } });
  await audit({ userId: user.id, clinicId: scoped.clinicId, action: 'doctor.availability.deleted', entity: 'DoctorAvailability', entityId: availabilityId });
  return { deleted: true };
}
