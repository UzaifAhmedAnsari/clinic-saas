import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../utils/async-handler.js';
import { ok } from '../utils/envelope.js';
import {
  generateAdminInsightsForUser,
  generateConsultationSummaryForUser,
  generatePatientSafeSummaryForUser,
  listAiLogsForUser
} from '../services/ai-workflow.service.js';

export const aiRouter = Router();
aiRouter.use(requireAuth);

aiRouter.post('/ai/consultation-summary', asyncHandler(async (req, res) => {
  ok(res, await generateConsultationSummaryForUser(req.user!, req.body));
}));

aiRouter.post('/ai/admin-insights', asyncHandler(async (req, res) => {
  ok(res, await generateAdminInsightsForUser(req.user!, req.body));
}));

aiRouter.post('/ai/patient-safe-summary', asyncHandler(async (req, res) => {
  ok(res, await generatePatientSafeSummaryForUser(req.user!, req.body));
}));

aiRouter.get('/clinics/:clinicId/ai/logs', asyncHandler(async (req, res) => {
  ok(res, await listAiLogsForUser(req.user!, req.params.clinicId, req.query));
}));
