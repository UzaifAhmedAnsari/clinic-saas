import { AppointmentStatus, InvoiceStatus, QueueStatus, Role, type Prisma } from '@prisma/client';
import type { z } from 'zod';
import {
  aiAdminInsightsSchema,
  aiConsultationSummarySchema,
  aiLogQuerySchema,
  aiPatientSafeSummarySchema,
  AI_PATIENT_SAFE_DISCLAIMER
} from '@clinicops/shared';
import { prisma } from '../db/prisma.js';
import { ApiError } from '../utils/api-error.js';
import { audit } from './audit.service.js';
import { generateAi, safeJsonParse, displaySummary } from './ai/index.js';
import { adminInsightsPrompt, consultationSummaryPrompt, patientSafeSummaryPrompt } from './ai/prompt-templates.js';

type RequestUser = NonNullable<Express.Request['user']>;
type ConsultationInput = z.infer<typeof aiConsultationSummarySchema>;
type AdminInsightsInput = z.infer<typeof aiAdminInsightsSchema>;
type PatientSafeInput = z.infer<typeof aiPatientSafeSummarySchema>;
type AiLogQuery = z.infer<typeof aiLogQuerySchema>;

type AiAccessMode = 'consultation-summary' | 'patient-safe-summary';

const visitNoteInclude = {
  appointment: {
    include: {
      clinic: { select: { id: true, name: true, slug: true } },
      doctor: { include: { user: { select: { id: true, name: true, email: true } } } },
      patient: { include: { user: { select: { id: true, name: true, email: true } } } },
      service: true
    }
  },
  patient: { include: { user: { select: { id: true, name: true, email: true } } } },
  doctor: { include: { user: { select: { id: true, name: true, email: true } } } }
} as const;

async function clinicMember(user: RequestUser, clinicId: string) {
  if (user.role === Role.SUPER_ADMIN) return { role: Role.SUPER_ADMIN };
  return prisma.clinicMember.findUnique({ where: { clinicId_userId: { clinicId, userId: user.id } }, select: { role: true, id: true } });
}

async function doctorProfileForUser(userId: string) {
  return prisma.doctorProfile.findUnique({ where: { userId }, select: { id: true, clinicId: true } });
}

async function requireClinicAiAccess(user: RequestUser, clinicId: string, allowed: Role[]) {
  const clinic = await prisma.clinic.findUnique({ where: { id: clinicId }, select: { id: true, isActive: true } });
  if (!clinic || !clinic.isActive) throw new ApiError(404, 'Clinic not found', 'CLINIC_NOT_FOUND');
  if (user.role === Role.SUPER_ADMIN) return { role: Role.SUPER_ADMIN };
  const member = await clinicMember(user, clinicId);
  if (!member) throw new ApiError(403, 'Clinic access denied', 'CLINIC_ACCESS_DENIED');
  if (!allowed.includes(member.role)) throw new ApiError(403, 'You do not have permission to use this AI workflow', 'AI_FORBIDDEN');
  return member;
}

async function resolveVisitNote(input: { visitNoteId?: string; appointmentId?: string }) {
  if (input.visitNoteId) {
    return prisma.visitNote.findUnique({ where: { id: input.visitNoteId }, include: visitNoteInclude });
  }
  if (input.appointmentId) {
    return prisma.visitNote.findUnique({ where: { appointmentId: input.appointmentId }, include: visitNoteInclude });
  }
  return null;
}

async function requireVisitNoteAiAccess(user: RequestUser, input: { visitNoteId?: string; appointmentId?: string }, mode: AiAccessMode) {
  const note = await resolveVisitNote(input);
  if (!note) throw new ApiError(404, 'Visit note not found. Save a consultation note before generating a summary.', 'VISIT_NOTE_NOT_FOUND');
  const clinicId = note.appointment.clinicId;
  if (user.role === Role.SUPER_ADMIN) return { note, clinicId, memberRole: Role.SUPER_ADMIN };
  const patientOwnsRecord = note.patient.userId === user.id;
  const member = await clinicMember(user, clinicId);
  const doctor = await doctorProfileForUser(user.id);
  const assignedDoctor = doctor?.id === note.doctorId;

  if (mode === 'consultation-summary') {
    if (member?.role === Role.CLINIC_ADMIN || assignedDoctor) return { note, clinicId, memberRole: assignedDoctor ? Role.DOCTOR : member.role };
    throw new ApiError(403, 'Only clinic admins or the assigned doctor can generate consultation summaries', 'AI_CONSULTATION_FORBIDDEN');
  }

  if (patientOwnsRecord || member?.role === Role.CLINIC_ADMIN || member?.role === Role.RECEPTIONIST || assignedDoctor) {
    return { note, clinicId, memberRole: patientOwnsRecord ? Role.PATIENT : assignedDoctor ? Role.DOCTOR : member?.role ?? user.role };
  }
  throw new ApiError(403, 'You cannot generate a patient-safe summary for this record', 'AI_PATIENT_SAFE_FORBIDDEN');
}

export async function generateConsultationSummaryForUser(user: RequestUser, input: ConsultationInput) {
  const data = aiConsultationSummarySchema.parse(input);
  let prompt: string;
  let clinicId = data.clinicId;
  let visitNoteId: string | undefined;
  let appointmentId = data.appointmentId;

  if (data.visitNoteId || data.appointmentId) {
    const access = await requireVisitNoteAiAccess(user, data, 'consultation-summary');
    prompt = consultationSummaryPrompt(access.note.rawNotes);
    clinicId = access.clinicId;
    visitNoteId = access.note.id;
    appointmentId = access.note.appointmentId;
  } else {
    if (!data.input || !data.clinicId) throw new ApiError(400, 'input and clinicId are required for ad-hoc consultation summaries', 'AI_INPUT_REQUIRED');
    await requireClinicAiAccess(user, data.clinicId, [Role.CLINIC_ADMIN, Role.DOCTOR]);
    prompt = consultationSummaryPrompt(data.input);
  }

  const result = await generateAi({ feature: 'consultation-summary', prompt, clinicId, userId: user.id });
  const parsed = safeJsonParse(result.output);
  const display = displaySummary(parsed);

  let savedNote = null;
  if (visitNoteId) {
    savedNote = await prisma.visitNote.update({ where: { id: visitNoteId }, data: { aiSummary: display }, include: visitNoteInclude });
    await audit({ userId: user.id, clinicId, action: 'ai.consultation_summary.generated', entity: 'VisitNote', entityId: visitNoteId, metadata: { appointmentId, provider: result.provider } });
  }

  return { feature: 'consultation-summary', provider: result.provider, output: parsed, display, visitNote: savedNote };
}

function dateRange(data: AdminInsightsInput) {
  const end = data.dateTo ? new Date(`${data.dateTo}T23:59:59.999Z`) : new Date();
  const start = data.dateFrom ? new Date(`${data.dateFrom}T00:00:00.000Z`) : new Date(end.getTime() - 7 * 24 * 60 * 60_000);
  return { start, end };
}

export async function collectOperationalMetrics(clinicId: string, data: AdminInsightsInput) {
  const { start, end } = dateRange(data);
  const appointmentWhere: Prisma.AppointmentWhereInput = { clinicId, startTime: { gte: start, lte: end } };
  const invoiceWhere: Prisma.InvoiceWhereInput = { clinicId, createdAt: { gte: start, lte: end } };

  const [clinic, appointmentsByStatus, queueByStatus, revenue, openInvoices, doctorVolume, dailyAppointments] = await Promise.all([
    prisma.clinic.findUnique({ where: { id: clinicId }, select: { id: true, name: true, slug: true, timezone: true } }),
    prisma.appointment.groupBy({ by: ['status'], where: appointmentWhere, _count: true }),
    prisma.queueToken.groupBy({ by: ['status'], where: { clinicId, createdAt: { gte: start, lte: end } }, _count: true }),
    data.includeFinancials
      ? prisma.invoice.aggregate({ where: invoiceWhere, _sum: { total: true, paidAmount: true }, _count: true })
      : Promise.resolve({ _sum: { total: 0, paidAmount: 0 }, _count: 0 } as any),
    data.includeFinancials
      ? prisma.invoice.count({ where: { ...invoiceWhere, status: { in: [InvoiceStatus.ISSUED, InvoiceStatus.PARTIALLY_PAID] } } })
      : Promise.resolve(0),
    prisma.appointment.groupBy({ by: ['doctorId'], where: { ...appointmentWhere, status: AppointmentStatus.COMPLETED }, _count: true }),
    prisma.appointment.findMany({ where: appointmentWhere, select: { startTime: true, status: true }, orderBy: { startTime: 'asc' } })
  ]);

  const byDay = dailyAppointments.reduce<Record<string, number>>((acc, row) => {
    const key = row.startTime.toISOString().slice(0, 10);
    acc[key] = (acc[key] ?? 0) + 1;
    return acc;
  }, {});

  return {
    clinic,
    range: { start: start.toISOString(), end: end.toISOString() },
    appointmentsByStatus,
    queueByStatus,
    revenue: {
      invoiceCount: revenue._count,
      totalBilled: revenue._sum.total ?? 0,
      paidAmount: revenue._sum.paidAmount ?? 0,
      openInvoices
    },
    doctorVolume,
    dailyAppointments: Object.entries(byDay).map(([date, count]) => ({ date, count })),
    safeguards: { medicalAdvice: false, source: 'database_metrics_only' }
  };
}

export async function generateAdminInsightsForUser(user: RequestUser, input: AdminInsightsInput) {
  const data = aiAdminInsightsSchema.parse(input);
  await requireClinicAiAccess(user, data.clinicId, [Role.CLINIC_ADMIN, Role.RECEPTIONIST, Role.DOCTOR]);
  const metrics = await collectOperationalMetrics(data.clinicId, data);
  const prompt = adminInsightsPrompt(metrics);
  const result = await generateAi({ feature: 'admin-insights', prompt, clinicId: data.clinicId, userId: user.id, context: metrics });
  const parsed = safeJsonParse(result.output);
  await audit({ userId: user.id, clinicId: data.clinicId, action: 'ai.admin_insights.generated', entity: 'AiLog', metadata: { provider: result.provider, range: metrics.range } });
  return { feature: 'admin-insights', provider: result.provider, output: parsed, display: displaySummary(parsed), metrics };
}

export async function generatePatientSafeSummaryForUser(user: RequestUser, input: PatientSafeInput) {
  const data = aiPatientSafeSummarySchema.parse(input);
  let prompt: string;
  let clinicId = data.clinicId;
  let visitNoteId: string | undefined;

  if (data.visitNoteId || data.appointmentId) {
    const access = await requireVisitNoteAiAccess(user, data, 'patient-safe-summary');
    prompt = patientSafeSummaryPrompt(access.note.rawNotes);
    clinicId = access.clinicId;
    visitNoteId = access.note.id;
  } else {
    if (!data.input || !data.clinicId) throw new ApiError(400, 'input and clinicId are required for ad-hoc patient-safe summaries', 'AI_INPUT_REQUIRED');
    await requireClinicAiAccess(user, data.clinicId, [Role.CLINIC_ADMIN, Role.RECEPTIONIST, Role.DOCTOR, Role.PATIENT]);
    prompt = patientSafeSummaryPrompt(data.input);
  }

  const result = await generateAi({ feature: 'patient-safe-summary', prompt, clinicId, userId: user.id });
  const parsed = { ...safeJsonParse(result.output), safetyDisclaimer: AI_PATIENT_SAFE_DISCLAIMER };
  const display = displaySummary(parsed);

  if (visitNoteId) {
    await audit({ userId: user.id, clinicId, action: 'ai.patient_safe_summary.generated', entity: 'VisitNote', entityId: visitNoteId, metadata: { provider: result.provider } });
  }

  return { feature: 'patient-safe-summary', provider: result.provider, output: parsed, display, safetyDisclaimer: AI_PATIENT_SAFE_DISCLAIMER };
}

export async function listAiLogsForUser(user: RequestUser, clinicId: string, query: AiLogQuery) {
  const data = aiLogQuerySchema.parse(query);
  await requireClinicAiAccess(user, clinicId, [Role.CLINIC_ADMIN]);
  return prisma.aiLog.findMany({
    where: { clinicId, ...(data.feature ? { feature: data.feature } : {}) },
    orderBy: { createdAt: 'desc' },
    take: data.limit,
    include: { user: { select: { id: true, name: true, email: true, role: true } } }
  });
}
