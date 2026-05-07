import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../utils/async-handler.js';
import { created, ok } from '../utils/envelope.js';
import {
  createInvoiceForUser,
  getInvoiceForUser,
  listInvoicesForUser,
  recordPaymentForUser,
  renderInvoicePdf,
  updateInvoiceForUser
} from '../services/invoices.service.js';

export const billingRouter = Router();
billingRouter.use(requireAuth);

billingRouter.get('/clinics/:clinicId/invoices', asyncHandler(async (req, res) => {
  ok(res, await listInvoicesForUser(req.user!, req.params.clinicId, req.query));
}));

billingRouter.post('/clinics/:clinicId/invoices', asyncHandler(async (req, res) => {
  created(res, await createInvoiceForUser(req.user!, req.params.clinicId, req.body));
}));

billingRouter.get('/invoices/:invoiceId', asyncHandler(async (req, res) => {
  ok(res, await getInvoiceForUser(req.user!, req.params.invoiceId));
}));

billingRouter.patch('/invoices/:invoiceId', asyncHandler(async (req, res) => {
  ok(res, await updateInvoiceForUser(req.user!, req.params.invoiceId, req.body));
}));

billingRouter.post('/invoices/:invoiceId/payments', asyncHandler(async (req, res) => {
  ok(res, await recordPaymentForUser(req.user!, req.params.invoiceId, req.body));
}));

billingRouter.get('/invoices/:invoiceId/pdf', asyncHandler(async (req, res) => {
  const invoice = await getInvoiceForUser(req.user!, req.params.invoiceId);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${invoice.invoiceNumber}.pdf"`);
  res.send(renderInvoicePdf(invoice));
}));
