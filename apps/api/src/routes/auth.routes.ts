import { Router } from 'express';
import { asyncHandler } from '../utils/async-handler.js';
import { ok, created } from '../utils/envelope.js';
import { login, me, register, requestPasswordReset, resetPassword, socialAuthIntent } from '../services/auth.service.js';
import { requireAuth } from '../middleware/auth.js';

export const authRouter = Router();

authRouter.post('/register', asyncHandler(async (req, res) => created(res, await register(req.body))));
authRouter.post('/login', asyncHandler(async (req, res) => ok(res, await login(req.body))));
authRouter.post('/logout', (_req, res) => ok(res, { message: 'Logged out' }));
authRouter.get('/me', requireAuth, asyncHandler(async (req, res) => ok(res, await me(req.user!.id))));
authRouter.post('/refresh', (_req, res) => ok(res, { message: 'Refresh token rotation is not enabled in this local build. Use login to obtain a new token.' }));
authRouter.post('/forgot-password', asyncHandler(async (req, res) => ok(res, await requestPasswordReset(req.body))));
authRouter.post('/reset-password', asyncHandler(async (req, res) => ok(res, await resetPassword(req.body))));
authRouter.post('/social-intent', asyncHandler(async (req, res) => ok(res, await socialAuthIntent(req.body))));
