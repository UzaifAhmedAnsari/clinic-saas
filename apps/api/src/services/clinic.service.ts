import { Role } from '@prisma/client';
import type { z } from 'zod';
import { clinicSchema, memberCreateSchema, memberUpdateSchema } from '@clinicops/shared';
import { prisma } from '../db/prisma.js';
import { ApiError } from '../utils/api-error.js';
import { audit } from './audit.service.js';

type ClinicInput = z.infer<typeof clinicSchema>;
type MemberCreateInput = z.infer<typeof memberCreateSchema>;
type MemberUpdateInput = z.infer<typeof memberUpdateSchema>;

const safeUserSelect = {
  id: true,
  name: true,
  email: true,
  phone: true,
  role: true,
  isActive: true,
  createdAt: true
} as const;

export async function listClinicsForUser(user: Express.Request['user']) {
  if (!user) throw new ApiError(401, 'Authentication required', 'AUTH_REQUIRED');
  const where = user.role === Role.SUPER_ADMIN
    ? { isActive: true }
    : { isActive: true, members: { some: { userId: user.id } } };

  return prisma.clinic.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: {
      _count: { select: { appointments: true, members: true, doctorProfiles: true, patientProfiles: true } },
      members: user.role === Role.SUPER_ADMIN
        ? { take: 4, orderBy: { createdAt: 'asc' }, include: { user: { select: safeUserSelect } } }
        : false
    }
  });
}

export async function createClinic(actorId: string, input: ClinicInput) {
  const data = clinicSchema.parse(input);
  const existing = await prisma.clinic.findUnique({ where: { slug: data.slug } });
  if (existing) throw new ApiError(409, 'Clinic slug is already in use', 'CLINIC_SLUG_TAKEN');

  const clinic = await prisma.clinic.create({ data });
  await audit({ userId: actorId, clinicId: clinic.id, action: 'clinic.created', entity: 'Clinic', entityId: clinic.id, metadata: { slug: clinic.slug } });
  return clinic;
}

export async function getClinicDetail(clinicId: string) {
  const clinic = await prisma.clinic.findUnique({
    where: { id: clinicId },
    include: {
      members: { orderBy: { createdAt: 'asc' }, include: { user: { select: safeUserSelect } } },
      _count: { select: { appointments: true, members: true, doctorProfiles: true, patientProfiles: true, invoices: true } }
    }
  });
  if (!clinic || !clinic.isActive) throw new ApiError(404, 'Clinic not found', 'CLINIC_NOT_FOUND');
  return clinic;
}

export async function updateClinic(actorId: string, clinicId: string, input: Partial<ClinicInput>) {
  const data = clinicSchema.partial().parse(input);
  if (data.slug) {
    const slugOwner = await prisma.clinic.findUnique({ where: { slug: data.slug }, select: { id: true } });
    if (slugOwner && slugOwner.id !== clinicId) throw new ApiError(409, 'Clinic slug is already in use', 'CLINIC_SLUG_TAKEN');
  }
  const clinic = await prisma.clinic.update({ where: { id: clinicId }, data });
  await audit({ userId: actorId, clinicId, action: 'clinic.updated', entity: 'Clinic', entityId: clinicId, metadata: data });
  return clinic;
}

export async function deactivateClinic(actorId: string, clinicId: string) {
  const clinic = await prisma.clinic.update({ where: { id: clinicId }, data: { isActive: false } });
  await audit({ userId: actorId, clinicId, action: 'clinic.deactivated', entity: 'Clinic', entityId: clinicId });
  return clinic;
}

export async function clinicStats(clinicId: string) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);

  const [appointments, todayAppointments, waitingQueue, revenue, patients, doctors, members] = await Promise.all([
    prisma.appointment.count({ where: { clinicId } }),
    prisma.appointment.count({ where: { clinicId, startTime: { gte: today, lt: tomorrow } } }),
    prisma.queueToken.count({ where: { clinicId, status: 'WAITING' } }),
    prisma.invoice.aggregate({ where: { clinicId }, _sum: { paidAmount: true, total: true } }),
    prisma.patientProfile.count({ where: { clinicId } }),
    prisma.doctorProfile.count({ where: { clinicId, isActive: true } }),
    prisma.clinicMember.count({ where: { clinicId } })
  ]);

  return { appointments, todayAppointments, waitingQueue, revenue, patients, doctors, members };
}

export async function listMembers(clinicId: string) {
  return prisma.clinicMember.findMany({
    where: { clinicId },
    orderBy: { createdAt: 'asc' },
    include: { user: { select: safeUserSelect } }
  });
}

function assertAssignableRole(role: Role) {
  if (role === Role.SUPER_ADMIN) {
    throw new ApiError(400, 'Super admin is a platform role and cannot be assigned as a clinic member', 'INVALID_MEMBER_ROLE');
  }
}

export async function addMember(actorId: string, clinicId: string, input: MemberCreateInput) {
  const data = memberCreateSchema.parse(input);
  assertAssignableRole(data.role);

  const user = await prisma.user.findUnique({ where: { email: data.email } });
  if (!user || !user.isActive) throw new ApiError(404, 'Active user not found for that email', 'USER_NOT_FOUND');
  if (user.role === Role.SUPER_ADMIN) throw new ApiError(400, 'Super admins do not need clinic membership', 'INVALID_MEMBER_USER');

  const member = await prisma.clinicMember.upsert({
    where: { clinicId_userId: { clinicId, userId: user.id } },
    update: { role: data.role },
    create: { clinicId, userId: user.id, role: data.role },
    include: { user: { select: safeUserSelect } }
  });
  await audit({ userId: actorId, clinicId, action: 'clinic.member.upserted', entity: 'ClinicMember', entityId: member.id, metadata: { role: data.role, targetUserId: user.id } });
  return member;
}

export async function updateMember(actorId: string, clinicId: string, memberId: string, input: MemberUpdateInput) {
  const data = memberUpdateSchema.parse(input);
  assertAssignableRole(data.role);

  const member = await prisma.clinicMember.findFirst({ where: { id: memberId, clinicId } });
  if (!member) throw new ApiError(404, 'Clinic member not found', 'MEMBER_NOT_FOUND');

  if (member.role === Role.CLINIC_ADMIN && data.role !== Role.CLINIC_ADMIN) {
    const admins = await prisma.clinicMember.count({ where: { clinicId, role: Role.CLINIC_ADMIN } });
    if (admins <= 1) throw new ApiError(409, 'A clinic must keep at least one clinic admin', 'LAST_CLINIC_ADMIN');
  }

  const updated = await prisma.clinicMember.update({
    where: { id: memberId },
    data: { role: data.role },
    include: { user: { select: safeUserSelect } }
  });
  await audit({ userId: actorId, clinicId, action: 'clinic.member.updated', entity: 'ClinicMember', entityId: memberId, metadata: { role: data.role } });
  return updated;
}

export async function removeMember(actorId: string, clinicId: string, memberId: string) {
  const member = await prisma.clinicMember.findFirst({ where: { id: memberId, clinicId } });
  if (!member) throw new ApiError(404, 'Clinic member not found', 'MEMBER_NOT_FOUND');

  if (member.role === Role.CLINIC_ADMIN) {
    const admins = await prisma.clinicMember.count({ where: { clinicId, role: Role.CLINIC_ADMIN } });
    if (admins <= 1) throw new ApiError(409, 'A clinic must keep at least one clinic admin', 'LAST_CLINIC_ADMIN');
  }

  await prisma.clinicMember.delete({ where: { id: memberId } });
  await audit({ userId: actorId, clinicId, action: 'clinic.member.removed', entity: 'ClinicMember', entityId: memberId, metadata: { targetUserId: member.userId } });
  return { deleted: true };
}
