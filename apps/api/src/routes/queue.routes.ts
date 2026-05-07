import { Router } from 'express';
import { QueueStatus, Role } from '@prisma/client';
import { queueListQuerySchema, queueStatusUpdateSchema } from '@clinicops/shared';
import { requireAuth } from '../middleware/auth.js';
import { requireClinicAccess, requireClinicRole } from '../middleware/clinic-scope.js';
import { asyncHandler } from '../utils/async-handler.js';
import { created, ok } from '../utils/envelope.js';
import { callQueueToken, completeQueueToken, createQueueToken, listQueueForUser, startQueueConsultation, updateQueueStatus } from '../services/queue.service.js';

export const queueRouter = Router();
queueRouter.use(requireAuth);

queueRouter.get('/clinics/:clinicId/queue', requireClinicAccess, asyncHandler(async (req, res) => {
  const query = queueListQuerySchema.parse(req.query);
  ok(res, await listQueueForUser(req.user!, req.params.clinicId, query));
}));

queueRouter.post('/clinics/:clinicId/queue', requireClinicAccess, requireClinicRole(Role.CLINIC_ADMIN, Role.RECEPTIONIST), asyncHandler(async (req, res) => {
  created(res, await createQueueToken(req.user!, req.params.clinicId, req.body));
}));

queueRouter.patch('/queue/:queueTokenId/status', asyncHandler(async (req, res) => {
  const data = queueStatusUpdateSchema.parse(req.body);
  ok(res, await updateQueueStatus(req.user!, req.params.queueTokenId, data.status as QueueStatus));
}));

queueRouter.post('/queue/:queueTokenId/call', asyncHandler(async (req, res) => {
  ok(res, await callQueueToken(req.user!, req.params.queueTokenId));
}));

queueRouter.post('/queue/:queueTokenId/start-consultation', asyncHandler(async (req, res) => {
  ok(res, await startQueueConsultation(req.user!, req.params.queueTokenId));
}));

queueRouter.post('/queue/:queueTokenId/complete', asyncHandler(async (req, res) => {
  ok(res, await completeQueueToken(req.user!, req.params.queueTokenId));
}));
