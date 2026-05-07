import { Router } from 'express';
import { ok } from '../utils/envelope.js';
import { asyncHandler } from '../utils/async-handler.js';
import { listEmailTemplates, renderEmailTemplate, type EmailTemplateKey } from '../services/email-template.service.js';

export const emailRouter = Router();

emailRouter.get('/email-templates', (_req, res) => ok(res, listEmailTemplates()));
emailRouter.get('/email-templates/:key/preview', asyncHandler(async (req, res) => ok(res, renderEmailTemplate(req.params.key as EmailTemplateKey, {
  name: 'Ayesha Khan',
  clinicName: 'Northside Family Clinic',
  resetUrl: 'http://localhost:3000/reset-password?token=sample-token',
  expiresIn: '30 minutes',
  appointmentTime: 'May 8, 2026 at 10:30 AM',
  invoiceNumber: 'INV-2026-0042',
  amount: '$129.00',
  loginUrl: 'http://localhost:3000/login',
  message: 'We are interested in rolling out ClinicOps for three branches.'
}))));
