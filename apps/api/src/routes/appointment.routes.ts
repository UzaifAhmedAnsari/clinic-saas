import { Router } from 'express';
import { AppointmentStatus, Role } from '@prisma/client';
import { z } from 'zod';
import { appointmentRescheduleSchema, appointmentStatusUpdateSchema, slotsQuerySchema } from '@clinicops/shared';
import { requireAuth } from '../middleware/auth.js';
import { requireClinicAccess } from '../middleware/clinic-scope.js';
import { requireRole } from '../middleware/role.js';
import { asyncHandler } from '../utils/async-handler.js';
import { created, ok } from '../utils/envelope.js';
import {
  createAppointment,
  createPublicAppointment,
  createSelfAppointment,
  deleteAppointment,
  generateDoctorSlots,
  getAppointmentForUser,
  listAppointmentsForUser,
  publicBookingOptions,
  rescheduleAppointment,
  updateAppointmentStatus
} from '../services/appointments.service.js';

export const appointmentRouter = Router();

appointmentRouter.get('/public/clinics/:clinicSlug/booking-options', asyncHandler(async (req, res) => {
  ok(res, await publicBookingOptions(req.params.clinicSlug));
}));

appointmentRouter.get('/public/doctors/:doctorId/slots', asyncHandler(async (req, res) => {
  const query = slotsQuerySchema.parse(req.query);
  ok(res, await generateDoctorSlots(req.params.doctorId, query.date, query.durationMins ?? 30, query.serviceId));
}));

appointmentRouter.post('/public/clinics/:clinicSlug/appointments', asyncHandler(async (req, res) => {
  created(res, await createPublicAppointment(req.params.clinicSlug, req.body));
}));

appointmentRouter.use(requireAuth);

appointmentRouter.get('/clinics/:clinicId/appointments', requireClinicAccess, asyncHandler(async (req, res) => {
  const query = z.object({
    status: z.nativeEnum(AppointmentStatus).optional(),
    from: z.coerce.date().optional(),
    to: z.coerce.date().optional(),
    limit: z.coerce.number().int().min(1).max(100).optional()
  }).parse(req.query);
  ok(res, await listAppointmentsForUser(req.user!, req.params.clinicId, query));
}));

appointmentRouter.post('/clinics/:clinicId/appointments/self', requireRole(Role.PATIENT), asyncHandler(async (req, res) => {
  created(res, await createSelfAppointment(req.user!, req.params.clinicId, req.body));
}));

appointmentRouter.post('/clinics/:clinicId/appointments', requireClinicAccess, asyncHandler(async (req, res) => {
  created(res, await createAppointment(req.user!, req.params.clinicId, req.body));
}));

appointmentRouter.get('/appointments/:appointmentId', asyncHandler(async (req, res) => {
  ok(res, await getAppointmentForUser(req.user!, req.params.appointmentId));
}));

appointmentRouter.patch('/appointments/:appointmentId/status', asyncHandler(async (req, res) => {
  const data = appointmentStatusUpdateSchema.parse(req.body);
  ok(res, await updateAppointmentStatus(req.user!, req.params.appointmentId, { ...data, status: data.status as AppointmentStatus }));
}));

appointmentRouter.patch('/appointments/:appointmentId/reschedule', asyncHandler(async (req, res) => {
  const data = appointmentRescheduleSchema.parse(req.body);
  ok(res, await rescheduleAppointment(req.user!, req.params.appointmentId, data));
}));

appointmentRouter.delete('/appointments/:appointmentId', asyncHandler(async (req, res) => {
  ok(res, await deleteAppointment(req.user!, req.params.appointmentId));
}));
