import { Router } from 'express';
import { asyncHandler } from '../utils/async-handler.js';
import { created, ok } from '../utils/envelope.js';
import { requireAuth } from '../middleware/auth.js';
import {
  generateVisitNoteSummary,
  getVisitNoteForAppointment,
  upsertVisitNoteForAppointment,
  updateVisitNote
} from '../services/consultation.service.js';

export const visitNoteRouter = Router();
visitNoteRouter.use(requireAuth);

visitNoteRouter.post('/appointments/:appointmentId/visit-note', asyncHandler(async (req, res) => {
  const note = await upsertVisitNoteForAppointment(req.user!, req.params.appointmentId, req.body);
  created(res, note);
}));

visitNoteRouter.get('/appointments/:appointmentId/visit-note', asyncHandler(async (req, res) => {
  ok(res, await getVisitNoteForAppointment(req.user!, req.params.appointmentId));
}));

visitNoteRouter.patch('/visit-notes/:visitNoteId', asyncHandler(async (req, res) => {
  ok(res, await updateVisitNote(req.user!, req.params.visitNoteId, req.body));
}));

visitNoteRouter.post('/visit-notes/:visitNoteId/ai-summary', asyncHandler(async (req, res) => {
  ok(res, await generateVisitNoteSummary(req.user!, req.params.visitNoteId));
}));
