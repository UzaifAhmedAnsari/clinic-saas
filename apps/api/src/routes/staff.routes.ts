import { Router } from 'express';
import { Role } from '@prisma/client';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { requireAuth } from '../middleware/auth.js';
import { requireClinicAccess, requireClinicRole } from '../middleware/clinic-scope.js';
import { prisma } from '../db/prisma.js';
import { asyncHandler } from '../utils/async-handler.js';
import { created, ok } from '../utils/envelope.js';
import { audit } from '../services/audit.service.js';
import { ApiError } from '../utils/api-error.js';

const receptionistSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().optional()
});

export const staffRouter = Router();
staffRouter.use(requireAuth);

staffRouter.get('/clinics/:clinicId/receptionists', requireClinicAccess, requireClinicRole(Role.CLINIC_ADMIN), asyncHandler(async (req, res) => {
  const rows = await prisma.clinicMember.findMany({
    where: { clinicId: req.params.clinicId, role: Role.RECEPTIONIST },
    include: { user: { select: { id: true, name: true, email: true, phone: true, role: true, isActive: true, createdAt: true } } },
    orderBy: { createdAt: 'desc' }
  });
  ok(res, rows);
}));

staffRouter.post('/clinics/:clinicId/receptionists', requireClinicAccess, requireClinicRole(Role.CLINIC_ADMIN), asyncHandler(async (req, res) => {
  const data = receptionistSchema.parse(req.body);
  const existingUser = await prisma.user.findUnique({ where: { email: data.email }, select: { id: true, role: true } });
  if (existingUser && existingUser.role !== Role.RECEPTIONIST) {
    throw new ApiError(409, 'Existing user is not a receptionist account', 'RECEPTIONIST_ROLE_CONFLICT');
  }
  const user = existingUser
    ? await prisma.user.update({ where: { id: existingUser.id }, data: { name: data.name, phone: data.phone } })
    : await prisma.user.create({ data: { name: data.name, email: data.email, phone: data.phone, role: Role.RECEPTIONIST, passwordHash: await bcrypt.hash('Password123!', 12) } });
  const member = await prisma.clinicMember.upsert({
    where: { clinicId_userId: { clinicId: req.params.clinicId, userId: user.id } },
    update: { role: Role.RECEPTIONIST },
    create: { clinicId: req.params.clinicId, userId: user.id, role: Role.RECEPTIONIST },
    include: { user: { select: { id: true, name: true, email: true, phone: true, role: true, isActive: true, createdAt: true } } }
  });
  await audit({ userId: req.user!.id, clinicId: req.params.clinicId, action: 'clinic.receptionist.upserted', entity: 'ClinicMember', entityId: member.id, metadata: { targetUserId: user.id } });
  created(res, member);
}));
