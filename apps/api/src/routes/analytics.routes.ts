import { Router } from 'express';
import { Role } from '@prisma/client';
import { requireAuth } from '../middleware/auth.js';
import { requireClinicAccess, requireClinicRole } from '../middleware/clinic-scope.js';
import { asyncHandler } from '../utils/async-handler.js';
import { ok } from '../utils/envelope.js';
import {
  generateAnalyticsSummaryForUser,
  getAnalyticsOverviewForUser,
  getAppointmentAnalyticsForUser,
  getDoctorAnalyticsForUser,
  getRevenueAnalyticsForUser
} from '../services/analytics.service.js';

export const analyticsRouter = Router();
analyticsRouter.use(requireAuth);

analyticsRouter.get('/clinics/:clinicId/analytics/overview', requireClinicAccess, requireClinicRole(Role.CLINIC_ADMIN, Role.RECEPTIONIST, Role.DOCTOR), asyncHandler(async (req, res) => {
  ok(res, await getAnalyticsOverviewForUser(req.user!, req.params.clinicId, req.query));
}));

analyticsRouter.get('/clinics/:clinicId/analytics/appointments', requireClinicAccess, requireClinicRole(Role.CLINIC_ADMIN, Role.RECEPTIONIST, Role.DOCTOR), asyncHandler(async (req, res) => {
  ok(res, await getAppointmentAnalyticsForUser(req.user!, req.params.clinicId, req.query));
}));

analyticsRouter.get('/clinics/:clinicId/analytics/revenue', requireClinicAccess, requireClinicRole(Role.CLINIC_ADMIN), asyncHandler(async (req, res) => {
  ok(res, await getRevenueAnalyticsForUser(req.user!, req.params.clinicId, req.query));
}));

analyticsRouter.get('/clinics/:clinicId/analytics/doctors', requireClinicAccess, requireClinicRole(Role.CLINIC_ADMIN, Role.RECEPTIONIST, Role.DOCTOR), asyncHandler(async (req, res) => {
  ok(res, await getDoctorAnalyticsForUser(req.user!, req.params.clinicId, req.query));
}));

analyticsRouter.post('/clinics/:clinicId/analytics/ai-summary', requireClinicAccess, requireClinicRole(Role.CLINIC_ADMIN), asyncHandler(async (req, res) => {
  ok(res, await generateAnalyticsSummaryForUser(req.user!, req.params.clinicId, req.body));
}));
