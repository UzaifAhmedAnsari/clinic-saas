import { Router } from 'express';
import { Role } from '@prisma/client';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/role.js';
import { requireClinicAccess, requireClinicRole } from '../middleware/clinic-scope.js';
import { asyncHandler } from '../utils/async-handler.js';
import { created, ok } from '../utils/envelope.js';
import {
  addMember,
  clinicStats,
  createClinic,
  deactivateClinic,
  getClinicDetail,
  listClinicsForUser,
  listMembers,
  removeMember,
  updateClinic,
  updateMember
} from '../services/clinic.service.js';

export const clinicRouter = Router();
clinicRouter.use(requireAuth);

clinicRouter.get('/', asyncHandler(async (req, res) => {
  ok(res, await listClinicsForUser(req.user));
}));

clinicRouter.post('/', requireRole(Role.SUPER_ADMIN), asyncHandler(async (req, res) => {
  created(res, await createClinic(req.user!.id, req.body));
}));

clinicRouter.get('/:clinicId', requireClinicAccess, asyncHandler(async (req, res) => {
  ok(res, await getClinicDetail(req.params.clinicId));
}));

clinicRouter.patch('/:clinicId', requireClinicAccess, requireClinicRole(Role.CLINIC_ADMIN), asyncHandler(async (req, res) => {
  ok(res, await updateClinic(req.user!.id, req.params.clinicId, req.body));
}));

clinicRouter.delete('/:clinicId', requireRole(Role.SUPER_ADMIN), asyncHandler(async (req, res) => {
  ok(res, await deactivateClinic(req.user!.id, req.params.clinicId));
}));

clinicRouter.get('/:clinicId/stats', requireClinicAccess, asyncHandler(async (req, res) => {
  ok(res, await clinicStats(req.params.clinicId));
}));

clinicRouter.get('/:clinicId/members', requireClinicAccess, asyncHandler(async (req, res) => {
  ok(res, await listMembers(req.params.clinicId));
}));

clinicRouter.post('/:clinicId/members', requireClinicAccess, requireClinicRole(Role.CLINIC_ADMIN), asyncHandler(async (req, res) => {
  created(res, await addMember(req.user!.id, req.params.clinicId, req.body));
}));

clinicRouter.patch('/:clinicId/members/:memberId', requireClinicAccess, requireClinicRole(Role.CLINIC_ADMIN), asyncHandler(async (req, res) => {
  ok(res, await updateMember(req.user!.id, req.params.clinicId, req.params.memberId, req.body));
}));

clinicRouter.delete('/:clinicId/members/:memberId', requireClinicAccess, requireClinicRole(Role.CLINIC_ADMIN), asyncHandler(async (req, res) => {
  ok(res, await removeMember(req.user!.id, req.params.clinicId, req.params.memberId));
}));
