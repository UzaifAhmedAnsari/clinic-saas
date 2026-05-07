import { Router } from 'express';
import { Role } from '@prisma/client';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import { requireClinicAccess, requireClinicRole } from '../middleware/clinic-scope.js';
import { requireRole } from '../middleware/role.js';
import { prisma } from '../db/prisma.js';
import { asyncHandler } from '../utils/async-handler.js';
import { ok } from '../utils/envelope.js';

const auditQuerySchema = z.object({
  clinicId: z.string().optional(),
  action: z.string().optional(),
  entity: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50)
});

export const auditRouter = Router();
auditRouter.use(requireAuth);

auditRouter.get('/audit-logs', requireRole(Role.SUPER_ADMIN), asyncHandler(async (req, res) => {
  const query = auditQuerySchema.parse(req.query);
  const rows = await prisma.auditLog.findMany({
    where: {
      ...(query.clinicId ? { clinicId: query.clinicId } : {}),
      ...(query.action ? { action: { contains: query.action, mode: 'insensitive' } } : {}),
      ...(query.entity ? { entity: { contains: query.entity, mode: 'insensitive' } } : {})
    },
    include: {
      clinic: { select: { id: true, name: true, slug: true } },
      user: { select: { id: true, name: true, email: true, role: true } }
    },
    orderBy: { createdAt: 'desc' },
    take: query.limit
  });
  ok(res, rows);
}));

auditRouter.get('/clinics/:clinicId/audit-logs', requireClinicAccess, requireClinicRole(Role.CLINIC_ADMIN), asyncHandler(async (req, res) => {
  const query = auditQuerySchema.parse(req.query);
  const rows = await prisma.auditLog.findMany({
    where: {
      clinicId: req.params.clinicId,
      ...(query.action ? { action: { contains: query.action, mode: 'insensitive' } } : {}),
      ...(query.entity ? { entity: { contains: query.entity, mode: 'insensitive' } } : {})
    },
    include: {
      clinic: { select: { id: true, name: true, slug: true } },
      user: { select: { id: true, name: true, email: true, role: true } }
    },
    orderBy: { createdAt: 'desc' },
    take: query.limit
  });
  ok(res, rows);
}));
