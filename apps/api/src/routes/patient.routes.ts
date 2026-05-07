import { mkdirSync } from 'node:fs';
import { Router } from 'express';
import { Role } from '@prisma/client';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import multer from 'multer';
import { medicalFileUploadRules } from '@clinicops/shared';
import { env } from '../config/env.js';
import { prisma } from '../db/prisma.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/role.js';
import { requireClinicAccess } from '../middleware/clinic-scope.js';
import { asyncHandler } from '../utils/async-handler.js';
import { created, ok } from '../utils/envelope.js';
import {
  createMedicalFileForUser,
  deleteMedicalFileForUser,
  listPatientFilesForUser,
  listPatientVisitsForUser
} from '../services/consultation.service.js';
import { listPatientInvoicesForUser } from '../services/invoices.service.js';

mkdirSync(env.UPLOAD_DIR, { recursive: true });
const upload = multer({ dest: env.UPLOAD_DIR, limits: { fileSize: medicalFileUploadRules.maxSizeBytes } });
export const patientRouter = Router();
patientRouter.use(requireAuth);

patientRouter.get('/patients/me/profile', asyncHandler(async (req, res) => {
  const profile = await prisma.patientProfile.findUnique({ where: { userId: req.user!.id }, include: { user: { select: { id: true, name: true, email: true, phone: true } }, appointments: { orderBy: { startTime: 'desc' }, take: 5 } } });
  if (!profile) return ok(res, null);
  ok(res, profile);
}));

patientRouter.get('/clinics/:clinicId/patients', requireClinicAccess, requireRole(Role.CLINIC_ADMIN, Role.RECEPTIONIST, Role.DOCTOR, Role.SUPER_ADMIN), asyncHandler(async (req, res) => {
  const patients = await prisma.patientProfile.findMany({ where: { clinicId: req.params.clinicId }, include: { user: { select: { id: true, name: true, email: true, phone: true } }, _count: { select: { appointments: true, invoices: true, visitNotes: true, files: true } } }, orderBy: { createdAt: 'desc' } });
  ok(res, patients);
}));

patientRouter.post('/clinics/:clinicId/patients', requireClinicAccess, requireRole(Role.CLINIC_ADMIN, Role.RECEPTIONIST, Role.SUPER_ADMIN), asyncHandler(async (req, res) => {
  const schema = z.object({ name: z.string().min(2), email: z.string().email(), phone: z.string().optional(), dateOfBirth: z.coerce.date().optional(), gender: z.string().optional(), address: z.string().optional(), emergencyContact: z.string().optional() });
  const data = schema.parse(req.body);
  const user = await prisma.user.upsert({ where: { email: data.email }, update: { name: data.name, phone: data.phone }, create: { name: data.name, email: data.email, phone: data.phone, role: Role.PATIENT, passwordHash: await bcrypt.hash('Password123!', 12) } });
  const patient = await prisma.patientProfile.upsert({ where: { userId: user.id }, update: { clinicId: req.params.clinicId, dateOfBirth: data.dateOfBirth, gender: data.gender, address: data.address, emergencyContact: data.emergencyContact }, create: { userId: user.id, clinicId: req.params.clinicId, dateOfBirth: data.dateOfBirth, gender: data.gender, address: data.address, emergencyContact: data.emergencyContact } });
  await prisma.clinicMember.upsert({ where: { clinicId_userId: { clinicId: req.params.clinicId, userId: user.id } }, update: {}, create: { clinicId: req.params.clinicId, userId: user.id, role: Role.PATIENT } });
  created(res, patient);
}));

patientRouter.get('/patients/:patientId', asyncHandler(async (req, res) => {
  // Reuse the visit access path by attempting to list zero-sensitive context through direct ownership/clinic rules.
  const patient = await prisma.patientProfile.findUniqueOrThrow({ where: { id: req.params.patientId }, include: { user: { select: { id: true, name: true, email: true, phone: true } }, appointments: { orderBy: { startTime: 'desc' }, take: 10, include: { doctor: { include: { user: { select: { id: true, name: true, email: true } } } }, service: true } }, invoices: { orderBy: { createdAt: 'desc' }, take: 5 } } });
  if (req.user!.role !== Role.SUPER_ADMIN && patient.userId !== req.user!.id) {
    if (!patient.clinicId) return res.status(403).json({ success: false, message: 'Patient access denied', code: 'PATIENT_ACCESS_DENIED', details: {} });
    const member = await prisma.clinicMember.findUnique({ where: { clinicId_userId: { clinicId: patient.clinicId, userId: req.user!.id } } });
    if (!member) return res.status(403).json({ success: false, message: 'Patient access denied', code: 'PATIENT_ACCESS_DENIED', details: {} });
    if (member.role === Role.DOCTOR) {
      const doctor = await prisma.doctorProfile.findUnique({ where: { userId: req.user!.id }, select: { id: true } });
      const assigned = doctor ? await prisma.appointment.findFirst({ where: { patientId: patient.id, doctorId: doctor.id }, select: { id: true } }) : null;
      if (!assigned) return res.status(403).json({ success: false, message: 'Doctor can only view assigned patients', code: 'PATIENT_ACCESS_DENIED', details: {} });
    }
  }
  ok(res, patient);
}));

patientRouter.patch('/patients/:patientId', requireRole(Role.CLINIC_ADMIN, Role.RECEPTIONIST, Role.SUPER_ADMIN, Role.PATIENT), asyncHandler(async (req, res) => ok(res, await prisma.patientProfile.update({ where: { id: req.params.patientId }, data: req.body }))));

patientRouter.get('/patients/:patientId/visits', asyncHandler(async (req, res) => {
  ok(res, await listPatientVisitsForUser(req.user!, req.params.patientId));
}));

patientRouter.get('/patients/:patientId/invoices', asyncHandler(async (req, res) => ok(res, await listPatientInvoicesForUser(req.user!, req.params.patientId))));

patientRouter.post('/patients/:patientId/files', upload.single('file'), asyncHandler(async (req, res) => {
  created(res, await createMedicalFileForUser(req.user!, req.params.patientId, req.file));
}));

patientRouter.get('/patients/:patientId/files', asyncHandler(async (req, res) => {
  ok(res, await listPatientFilesForUser(req.user!, req.params.patientId));
}));

patientRouter.delete('/files/:fileId', asyncHandler(async (req, res) => {
  ok(res, await deleteMedicalFileForUser(req.user!, req.params.fileId));
}));
