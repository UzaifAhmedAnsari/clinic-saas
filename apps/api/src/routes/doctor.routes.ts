import { Router } from 'express';
import { Role } from '@prisma/client';
import { slotsQuerySchema } from '@clinicops/shared';
import { requireAuth } from '../middleware/auth.js';
import { requireClinicAccess, requireClinicRole } from '../middleware/clinic-scope.js';
import { asyncHandler } from '../utils/async-handler.js';
import { created, ok } from '../utils/envelope.js';
import { generateDoctorSlots } from '../services/appointments.service.js';
import {
  createAvailability,
  createDoctor,
  createService,
  deactivateDoctor,
  deactivateService,
  deleteAvailability,
  getDoctor,
  listAvailability,
  listDoctors,
  listServices,
  updateAvailability,
  updateDoctor,
  updateService
} from '../services/doctors.service.js';

export const doctorRouter = Router();
doctorRouter.use(requireAuth);

doctorRouter.get('/clinics/:clinicId/doctors', requireClinicAccess, asyncHandler(async (req, res) => {
  ok(res, await listDoctors(req.params.clinicId, {
    includeInactive: req.query.includeInactive === 'true',
    query: typeof req.query.q === 'string' ? req.query.q : undefined
  }));
}));

doctorRouter.post('/clinics/:clinicId/doctors', requireClinicAccess, requireClinicRole(Role.CLINIC_ADMIN), asyncHandler(async (req, res) => {
  created(res, await createDoctor(req.user!.id, req.params.clinicId, req.body));
}));

doctorRouter.get('/clinics/:clinicId/services', requireClinicAccess, asyncHandler(async (req, res) => {
  ok(res, await listServices(req.params.clinicId, req.query.includeInactive === 'true'));
}));

doctorRouter.post('/clinics/:clinicId/services', requireClinicAccess, requireClinicRole(Role.CLINIC_ADMIN), asyncHandler(async (req, res) => {
  created(res, await createService(req.user!.id, req.params.clinicId, req.body));
}));

doctorRouter.patch('/clinics/:clinicId/services/:serviceId', requireClinicAccess, requireClinicRole(Role.CLINIC_ADMIN), asyncHandler(async (req, res) => {
  ok(res, await updateService(req.user!.id, req.params.clinicId, req.params.serviceId, req.body));
}));

doctorRouter.delete('/clinics/:clinicId/services/:serviceId', requireClinicAccess, requireClinicRole(Role.CLINIC_ADMIN), asyncHandler(async (req, res) => {
  ok(res, await deactivateService(req.user!.id, req.params.clinicId, req.params.serviceId));
}));

doctorRouter.get('/doctors/:doctorId', asyncHandler(async (req, res) => {
  ok(res, await getDoctor(req.user!, req.params.doctorId));
}));

doctorRouter.patch('/doctors/:doctorId', asyncHandler(async (req, res) => {
  ok(res, await updateDoctor(req.user!, req.params.doctorId, req.body));
}));

doctorRouter.delete('/doctors/:doctorId', asyncHandler(async (req, res) => {
  ok(res, await deactivateDoctor(req.user!, req.params.doctorId));
}));

doctorRouter.get('/doctors/:doctorId/availability', asyncHandler(async (req, res) => {
  ok(res, await listAvailability(req.user!, req.params.doctorId));
}));

doctorRouter.post('/doctors/:doctorId/availability', asyncHandler(async (req, res) => {
  created(res, await createAvailability(req.user!, req.params.doctorId, req.body));
}));

doctorRouter.patch('/doctors/:doctorId/availability/:availabilityId', asyncHandler(async (req, res) => {
  ok(res, await updateAvailability(req.user!, req.params.doctorId, req.params.availabilityId, req.body));
}));

doctorRouter.delete('/doctors/:doctorId/availability/:availabilityId', asyncHandler(async (req, res) => {
  ok(res, await deleteAvailability(req.user!, req.params.doctorId, req.params.availabilityId));
}));

doctorRouter.get('/doctors/:doctorId/slots', asyncHandler(async (req, res) => {
  await getDoctor(req.user!, req.params.doctorId);
  const query = slotsQuerySchema.parse(req.query);
  ok(res, await generateDoctorSlots(req.params.doctorId, query.date, query.durationMins ?? 30, query.serviceId));
}));
