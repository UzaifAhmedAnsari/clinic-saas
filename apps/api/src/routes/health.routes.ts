import { Router } from 'express';
import { ok } from '../utils/envelope.js';

export const healthRouter = Router();
healthRouter.get('/health', (_req, res) => ok(res, { status: 'ok', service: 'clinicops-api', timestamp: new Date().toISOString() }));
