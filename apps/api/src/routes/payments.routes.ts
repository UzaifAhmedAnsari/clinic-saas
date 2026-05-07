import { Router } from 'express';
import { ok, created } from '../utils/envelope.js';
import { asyncHandler } from '../utils/async-handler.js';
import { requireAuth } from '../middleware/auth.js';
import { completeCheckoutSession, createCheckoutSession, getCheckoutSession, listBillingPlans, listClinicSubscriptions } from '../services/payments.service.js';

export const paymentsRouter = Router();

paymentsRouter.get('/billing/plans', (_req, res) => ok(res, listBillingPlans()));
paymentsRouter.post('/billing/checkout-sessions', requireAuth, asyncHandler(async (req, res) => created(res, await createCheckoutSession(req.body, req.user!.id))));
paymentsRouter.get('/billing/checkout-sessions/:sessionId', requireAuth, asyncHandler(async (req, res) => ok(res, await getCheckoutSession(req.params.sessionId))));
paymentsRouter.post('/billing/checkout-sessions/:sessionId/complete', requireAuth, asyncHandler(async (req, res) => ok(res, await completeCheckoutSession({ sessionId: req.params.sessionId }))));
paymentsRouter.get('/clinics/:clinicId/subscriptions', requireAuth, asyncHandler(async (req, res) => ok(res, await listClinicSubscriptions(req.params.clinicId))));
paymentsRouter.post('/webhooks/stripe', asyncHandler(async (_req, res) => ok(res, { received: true, provider: 'mock_stripe' })));
