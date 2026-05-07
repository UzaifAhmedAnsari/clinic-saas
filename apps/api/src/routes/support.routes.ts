import { Router } from 'express';
import { ok, created } from '../utils/envelope.js';
import { asyncHandler } from '../utils/async-handler.js';
import { answerSupportChat, createSalesLead } from '../services/support.service.js';
import { requireAuth } from '../middleware/auth.js';

export const supportRouter = Router();

supportRouter.post('/support/chat', asyncHandler(async (req, res) => ok(res, await answerSupportChat(req.body, req.user?.id))));
supportRouter.post('/support/contact-sales', asyncHandler(async (req, res) => created(res, await createSalesLead(req.body))));
supportRouter.post('/support/workspace-chat', requireAuth, asyncHandler(async (req, res) => ok(res, await answerSupportChat(req.body, req.user!.id))));
