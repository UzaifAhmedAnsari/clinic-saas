import { AppointmentStatus, InvoiceStatus, Role, type Prisma } from '@prisma/client';
import type { z } from 'zod';
import { analyticsAiSummarySchema, analyticsRangeQuerySchema } from '@clinicops/shared';
import { prisma } from '../db/prisma.js';
import { ApiError } from '../utils/api-error.js';
import { audit } from './audit.service.js';
import { generateAdminInsightsForUser } from './ai-workflow.service.js';

type RequestUser = NonNullable<Express.Request['user']>;
type AnalyticsAiInput = z.infer<typeof analyticsAiSummarySchema>;
type AnalyticsRole = Role.SUPER_ADMIN | Role.CLINIC_ADMIN | Role.DOCTOR | Role.RECEPTIONIST;

type DailyAccumulator = {
  date: string;
  total: number;
  pending: number;
  confirmed: number;
  checkedIn: number;
  inConsultation: number;
  completed: number;
  cancelled: number;
  noShow: number;
};

const appointmentStatuses = [
  AppointmentStatus.PENDING,
  AppointmentStatus.CONFIRMED,
  AppointmentStatus.CHECKED_IN,
  AppointmentStatus.IN_CONSULTATION,
  AppointmentStatus.COMPLETED,
  AppointmentStatus.CANCELLED,
  AppointmentStatus.NO_SHOW
] as const;

const invoiceStatuses = [
  InvoiceStatus.DRAFT,
  InvoiceStatus.ISSUED,
  InvoiceStatus.PARTIALLY_PAID,
  InvoiceStatus.PAID,
  InvoiceStatus.CANCELLED,
  InvoiceStatus.REFUNDED
] as const;

function toMoney(value: unknown) {
  return Number(value ?? 0);
}

function percent(numerator: number, denominator: number) {
  return denominator > 0 ? Number(((numerator / denominator) * 100).toFixed(1)) : 0;
}

function dateKey(value: Date) {
  return value.toISOString().slice(0, 10);
}

function startOfDay(value: Date) {
  const d = new Date(value);
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

function endOfDay(value: Date) {
  const d = new Date(value);
  d.setUTCHours(23, 59, 59, 999);
  return d;
}

function addDays(value: Date, days: number) {
  const d = new Date(value);
  d.setUTCDate(d.getUTCDate() + days);
  return d;
}

function parseRange(input: unknown) {
  const data = analyticsRangeQuerySchema.parse(input ?? {});
  const end = data.dateTo ? endOfDay(new Date(`${data.dateTo}T00:00:00.000Z`)) : endOfDay(new Date());
  const start = data.dateFrom ? startOfDay(new Date(`${data.dateFrom}T00:00:00.000Z`)) : startOfDay(addDays(end, -29));
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start > end) {
    throw new ApiError(400, 'Invalid analytics date range', 'ANALYTICS_DATE_RANGE_INVALID');
  }
  return { ...data, start, end, startDate: dateKey(start), endDate: dateKey(end) };
}

function emptyDaily(start: Date, end: Date) {
  const rows: Record<string, DailyAccumulator> = {};
  for (let cursor = startOfDay(start); cursor <= end; cursor = addDays(cursor, 1)) {
    const key = dateKey(cursor);
    rows[key] = {
      date: key,
      total: 0,
      pending: 0,
      confirmed: 0,
      checkedIn: 0,
      inConsultation: 0,
      completed: 0,
      cancelled: 0,
      noShow: 0
    };
  }
  return rows;
}

function normalizedStatusCounts(rows: { status: AppointmentStatus; _count: number | { status?: number; _all?: number } }[]) {
  const counts = appointmentStatuses.map((status) => ({ status, count: 0 }));
  for (const row of rows) {
    const target = counts.find((item) => item.status === row.status);
    const raw = typeof row._count === 'number' ? row._count : row._count.status ?? row._count._all ?? 0;
    if (target) target.count = raw;
  }
  return counts;
}

function normalizedInvoiceStatusCounts(rows: { status: InvoiceStatus; _count: number | { status?: number; _all?: number }; _sum?: { total?: unknown; paidAmount?: unknown } }[]) {
  return invoiceStatuses.map((status) => {
    const row = rows.find((item) => item.status === status);
    const count = row ? (typeof row._count === 'number' ? row._count : row._count.status ?? row._count._all ?? 0) : 0;
    return { status, count, total: toMoney(row?._sum?.total), paidAmount: toMoney(row?._sum?.paidAmount) };
  });
}

async function analyticsRoleForUser(user: RequestUser, clinicId: string): Promise<AnalyticsRole> {
  if (user.role === Role.SUPER_ADMIN) return Role.SUPER_ADMIN;
  const member = await prisma.clinicMember.findUnique({
    where: { clinicId_userId: { clinicId, userId: user.id } },
    select: { role: true }
  });
  if (!member) throw new ApiError(403, 'Clinic access denied', 'CLINIC_ACCESS_DENIED');
  if (![Role.CLINIC_ADMIN, Role.DOCTOR, Role.RECEPTIONIST].includes(member.role)) {
    throw new ApiError(403, 'Patients cannot access clinic analytics', 'ANALYTICS_FORBIDDEN');
  }
  return member.role as AnalyticsRole;
}

async function scopedDoctorId(user: RequestUser, clinicId: string, requestedDoctorId?: string) {
  const role = await analyticsRoleForUser(user, clinicId);
  if (role === Role.DOCTOR) {
    const doctor = await prisma.doctorProfile.findFirst({ where: { clinicId, userId: user.id }, select: { id: true } });
    if (!doctor) throw new ApiError(403, 'Doctor analytics profile not found for this clinic', 'DOCTOR_PROFILE_REQUIRED');
    if (requestedDoctorId && requestedDoctorId !== doctor.id) {
      throw new ApiError(403, 'Doctors can only view their own analytics', 'DOCTOR_ANALYTICS_FORBIDDEN');
    }
    return { role, doctorId: doctor.id, canViewFinancials: false };
  }
  return { role, doctorId: requestedDoctorId, canViewFinancials: role === Role.SUPER_ADMIN || role === Role.CLINIC_ADMIN };
}

function appointmentWhere(clinicId: string, range: ReturnType<typeof parseRange>, doctorId?: string): Prisma.AppointmentWhereInput {
  return {
    clinicId,
    startTime: { gte: range.start, lte: range.end },
    ...(doctorId ? { doctorId } : {}),
    ...(range.status ? { status: range.status as AppointmentStatus } : {})
  };
}

async function patientCohorts(clinicId: string, range: ReturnType<typeof parseRange>, doctorId?: string) {
  const appointments = await prisma.appointment.findMany({
    where: appointmentWhere(clinicId, range, doctorId),
    distinct: ['patientId'],
    select: { patientId: true }
  });
  const patientIds = appointments.map((row) => row.patientId);
  if (patientIds.length === 0) return { newPatients: 0, returningPatients: 0, uniquePatients: 0 };

  const priorVisits = await prisma.appointment.groupBy({
    by: ['patientId'],
    where: { clinicId, patientId: { in: patientIds }, startTime: { lt: range.start } },
    _count: true
  });
  const returning = new Set(priorVisits.map((row) => row.patientId));
  return {
    newPatients: patientIds.length - returning.size,
    returningPatients: returning.size,
    uniquePatients: patientIds.length
  };
}

async function averageWaitMinutes(clinicId: string, range: ReturnType<typeof parseRange>, doctorId?: string) {
  const rows = await prisma.queueToken.findMany({
    where: {
      clinicId,
      createdAt: { gte: range.start, lte: range.end },
      calledAt: { not: null },
      ...(doctorId ? { appointment: { is: { doctorId } } } : {})
    },
    select: { createdAt: true, calledAt: true }
  });
  const waits = rows
    .filter((row) => row.calledAt)
    .map((row) => Math.max(0, (row.calledAt!.getTime() - row.createdAt.getTime()) / 60_000));
  if (waits.length === 0) return 0;
  return Number((waits.reduce((sum, value) => sum + value, 0) / waits.length).toFixed(1));
}

async function revenueTotals(clinicId: string, range: ReturnType<typeof parseRange>, doctorId?: string) {
  const where: Prisma.InvoiceWhereInput = {
    clinicId,
    createdAt: { gte: range.start, lte: range.end },
    ...(doctorId ? { appointment: { is: { doctorId } } } : {})
  };
  const [aggregate, byStatus, invoices] = await Promise.all([
    prisma.invoice.aggregate({ where, _sum: { total: true, paidAmount: true }, _count: true }),
    prisma.invoice.groupBy({ by: ['status'], where, _count: true, _sum: { total: true, paidAmount: true } }),
    prisma.invoice.findMany({ where, select: { createdAt: true, total: true, paidAmount: true } })
  ]);
  const totalBilled = toMoney(aggregate._sum.total);
  const paidAmount = toMoney(aggregate._sum.paidAmount);
  const outstanding = Math.max(0, Number((totalBilled - paidAmount).toFixed(2)));
  return {
    invoiceCount: aggregate._count,
    totalBilled,
    paidAmount,
    outstanding,
    collectionRate: percent(paidAmount, totalBilled),
    averageInvoiceValue: aggregate._count > 0 ? Number((totalBilled / aggregate._count).toFixed(2)) : 0,
    byStatus: normalizedInvoiceStatusCounts(byStatus as any),
    invoices
  };
}

export async function getAnalyticsOverviewForUser(user: RequestUser, clinicId: string, input: unknown) {
  const range = parseRange(input);
  const scope = await scopedDoctorId(user, clinicId, range.doctorId);
  const where = appointmentWhere(clinicId, range, scope.doctorId);

  const [statusRows, totalAppointments, waitMinutes, cohorts, revenue] = await Promise.all([
    prisma.appointment.groupBy({ by: ['status'], where, _count: true }),
    prisma.appointment.count({ where }),
    averageWaitMinutes(clinicId, range, scope.doctorId),
    patientCohorts(clinicId, range, scope.doctorId),
    scope.canViewFinancials ? revenueTotals(clinicId, range, scope.doctorId) : Promise.resolve(null)
  ]);

  const statusCounts = normalizedStatusCounts(statusRows as any);
  const completed = statusCounts.find((row) => row.status === AppointmentStatus.COMPLETED)?.count ?? 0;
  const cancelled = statusCounts.find((row) => row.status === AppointmentStatus.CANCELLED)?.count ?? 0;
  const noShow = statusCounts.find((row) => row.status === AppointmentStatus.NO_SHOW)?.count ?? 0;
  const active = statusCounts
    .filter((row) => [AppointmentStatus.PENDING, AppointmentStatus.CONFIRMED, AppointmentStatus.CHECKED_IN, AppointmentStatus.IN_CONSULTATION].includes(row.status))
    .reduce((sum, row) => sum + row.count, 0);

  return {
    range: { dateFrom: range.startDate, dateTo: range.endDate },
    scope: { role: scope.role, doctorId: scope.doctorId ?? null, financialsIncluded: Boolean(revenue) },
    stats: {
      totalAppointments,
      activeAppointments: active,
      completedAppointments: completed,
      cancelledAppointments: cancelled,
      noShowAppointments: noShow,
      cancellationRate: percent(cancelled, totalAppointments),
      noShowRate: percent(noShow, totalAppointments),
      averageWaitMins: waitMinutes,
      ...cohorts
    },
    revenue: revenue ? {
      invoiceCount: revenue.invoiceCount,
      totalBilled: revenue.totalBilled,
      paidAmount: revenue.paidAmount,
      outstanding: revenue.outstanding,
      collectionRate: revenue.collectionRate,
      averageInvoiceValue: revenue.averageInvoiceValue,
      byStatus: revenue.byStatus
    } : null,
    statusCounts
  };
}

export async function getAppointmentAnalyticsForUser(user: RequestUser, clinicId: string, input: unknown) {
  const range = parseRange(input);
  const scope = await scopedDoctorId(user, clinicId, range.doctorId);
  const where = appointmentWhere(clinicId, range, scope.doctorId);
  const [statusRows, rows, cohorts] = await Promise.all([
    prisma.appointment.groupBy({ by: ['status'], where, _count: true }),
    prisma.appointment.findMany({ where, select: { startTime: true, status: true }, orderBy: { startTime: 'asc' } }),
    patientCohorts(clinicId, range, scope.doctorId)
  ]);

  const daily = emptyDaily(range.start, range.end);
  for (const row of rows) {
    const key = dateKey(row.startTime);
    const bucket = daily[key];
    if (!bucket) continue;
    bucket.total += 1;
    if (row.status === AppointmentStatus.PENDING) bucket.pending += 1;
    if (row.status === AppointmentStatus.CONFIRMED) bucket.confirmed += 1;
    if (row.status === AppointmentStatus.CHECKED_IN) bucket.checkedIn += 1;
    if (row.status === AppointmentStatus.IN_CONSULTATION) bucket.inConsultation += 1;
    if (row.status === AppointmentStatus.COMPLETED) bucket.completed += 1;
    if (row.status === AppointmentStatus.CANCELLED) bucket.cancelled += 1;
    if (row.status === AppointmentStatus.NO_SHOW) bucket.noShow += 1;
  }

  const statusCounts = normalizedStatusCounts(statusRows as any);
  const total = rows.length;
  const cancelled = statusCounts.find((row) => row.status === AppointmentStatus.CANCELLED)?.count ?? 0;
  const noShow = statusCounts.find((row) => row.status === AppointmentStatus.NO_SHOW)?.count ?? 0;

  return {
    range: { dateFrom: range.startDate, dateTo: range.endDate },
    scope: { role: scope.role, doctorId: scope.doctorId ?? null },
    totals: { totalAppointments: total, cancellationRate: percent(cancelled, total), noShowRate: percent(noShow, total), ...cohorts },
    statusCounts,
    dailySeries: Object.values(daily)
  };
}

export async function getRevenueAnalyticsForUser(user: RequestUser, clinicId: string, input: unknown) {
  const range = parseRange(input);
  const scope = await scopedDoctorId(user, clinicId, range.doctorId);
  if (!scope.canViewFinancials) throw new ApiError(403, 'You do not have permission to view revenue analytics', 'REVENUE_ANALYTICS_FORBIDDEN');
  const revenue = await revenueTotals(clinicId, range, scope.doctorId);
  const daily: Record<string, { date: string; totalBilled: number; paidAmount: number; outstanding: number; invoiceCount: number }> = {};
  for (let cursor = startOfDay(range.start); cursor <= range.end; cursor = addDays(cursor, 1)) {
    const key = dateKey(cursor);
    daily[key] = { date: key, totalBilled: 0, paidAmount: 0, outstanding: 0, invoiceCount: 0 };
  }
  for (const invoice of revenue.invoices) {
    const key = dateKey(invoice.createdAt);
    const bucket = daily[key];
    if (!bucket) continue;
    const total = toMoney(invoice.total);
    const paid = toMoney(invoice.paidAmount);
    bucket.invoiceCount += 1;
    bucket.totalBilled = Number((bucket.totalBilled + total).toFixed(2));
    bucket.paidAmount = Number((bucket.paidAmount + paid).toFixed(2));
    bucket.outstanding = Number((bucket.outstanding + Math.max(0, total - paid)).toFixed(2));
  }

  const itemRows = await prisma.invoiceItem.findMany({
    where: {
      invoice: {
        is: {
          clinicId,
          createdAt: { gte: range.start, lte: range.end },
          ...(scope.doctorId ? { appointment: { is: { doctorId: scope.doctorId } } } : {})
        }
      }
    },
    select: { description: true, quantity: true, total: true }
  });
  const topItemMap = itemRows.reduce<Record<string, { description: string; quantity: number; total: number; invoiceLines: number }>>((acc, item) => {
    const current = acc[item.description] ?? { description: item.description, quantity: 0, total: 0, invoiceLines: 0 };
    current.quantity += item.quantity;
    current.total = Number((current.total + toMoney(item.total)).toFixed(2));
    current.invoiceLines += 1;
    acc[item.description] = current;
    return acc;
  }, {});
  const topItems = (Object.values(topItemMap) as { description: string; quantity: number; total: number; invoiceLines: number }[]).sort((a, b) => b.total - a.total).slice(0, 8);

  return {
    range: { dateFrom: range.startDate, dateTo: range.endDate },
    scope: { role: scope.role, doctorId: scope.doctorId ?? null },
    totals: {
      invoiceCount: revenue.invoiceCount,
      totalBilled: revenue.totalBilled,
      paidAmount: revenue.paidAmount,
      outstanding: revenue.outstanding,
      collectionRate: revenue.collectionRate,
      averageInvoiceValue: revenue.averageInvoiceValue
    },
    byStatus: revenue.byStatus,
    dailySeries: Object.values(daily),
    topItems
  };
}

export async function getDoctorAnalyticsForUser(user: RequestUser, clinicId: string, input: unknown) {
  const range = parseRange(input);
  const scope = await scopedDoctorId(user, clinicId, range.doctorId);
  const doctorWhere: Prisma.DoctorProfileWhereInput = { clinicId, ...(scope.doctorId ? { id: scope.doctorId } : {}) };
  const doctors = await prisma.doctorProfile.findMany({
    where: doctorWhere,
    include: { user: { select: { id: true, name: true, email: true } } },
    orderBy: { createdAt: 'asc' }
  });
  const doctorIds = doctors.map((doctor) => doctor.id);
  if (doctorIds.length === 0) {
    return { range: { dateFrom: range.startDate, dateTo: range.endDate }, scope: { role: scope.role, doctorId: scope.doctorId ?? null }, doctors: [] };
  }

  const [appointments, revenueRows] = await Promise.all([
    prisma.appointment.findMany({
      where: { clinicId, doctorId: { in: doctorIds }, startTime: { gte: range.start, lte: range.end } },
      select: { doctorId: true, status: true, startTime: true, endTime: true, patientId: true }
    }),
    scope.canViewFinancials
      ? prisma.invoice.findMany({
          where: { clinicId, createdAt: { gte: range.start, lte: range.end }, appointment: { is: { doctorId: { in: doctorIds } } } },
          select: { paidAmount: true, total: true, appointment: { select: { doctorId: true } } }
        })
      : Promise.resolve([])
  ]);

  const rows = doctors.map((doctor) => {
    const doctorAppointments = appointments.filter((appointment) => appointment.doctorId === doctor.id);
    const total = doctorAppointments.length;
    const completed = doctorAppointments.filter((appointment) => appointment.status === AppointmentStatus.COMPLETED).length;
    const cancelled = doctorAppointments.filter((appointment) => appointment.status === AppointmentStatus.CANCELLED).length;
    const noShow = doctorAppointments.filter((appointment) => appointment.status === AppointmentStatus.NO_SHOW).length;
    const completedDurations = doctorAppointments
      .filter((appointment) => appointment.status === AppointmentStatus.COMPLETED)
      .map((appointment) => Math.max(0, (appointment.endTime.getTime() - appointment.startTime.getTime()) / 60_000));
    const revenue = revenueRows
      .filter((invoice) => invoice.appointment?.doctorId === doctor.id)
      .reduce((acc, invoice) => {
        acc.totalBilled += toMoney(invoice.total);
        acc.paidAmount += toMoney(invoice.paidAmount);
        return acc;
      }, { totalBilled: 0, paidAmount: 0 });
    const uniquePatients = new Set(doctorAppointments.map((appointment) => appointment.patientId)).size;

    return {
      doctorId: doctor.id,
      name: doctor.user.name,
      email: doctor.user.email,
      specialization: doctor.specialization,
      totalAppointments: total,
      completedAppointments: completed,
      cancelledAppointments: cancelled,
      noShowAppointments: noShow,
      uniquePatients,
      completionRate: percent(completed, total),
      cancellationRate: percent(cancelled, total),
      averageConsultationMins: completedDurations.length > 0 ? Number((completedDurations.reduce((sum, value) => sum + value, 0) / completedDurations.length).toFixed(1)) : 0,
      revenue: scope.canViewFinancials ? { totalBilled: Number(revenue.totalBilled.toFixed(2)), paidAmount: Number(revenue.paidAmount.toFixed(2)) } : null
    };
  });

  return {
    range: { dateFrom: range.startDate, dateTo: range.endDate },
    scope: { role: scope.role, doctorId: scope.doctorId ?? null, financialsIncluded: scope.canViewFinancials },
    doctors: rows.sort((a, b) => b.completedAppointments - a.completedAppointments)
  };
}

export async function generateAnalyticsSummaryForUser(user: RequestUser, clinicId: string, input: AnalyticsAiInput) {
  const data = analyticsAiSummarySchema.parse(input ?? {});
  const role = await analyticsRoleForUser(user, clinicId);
  if (![Role.SUPER_ADMIN, Role.CLINIC_ADMIN].includes(role)) {
    throw new ApiError(403, 'Only clinic admins can generate analytics AI summaries', 'ANALYTICS_AI_FORBIDDEN');
  }
  const result = await generateAdminInsightsForUser(user, { clinicId, ...data });
  await audit({ userId: user.id, clinicId, action: 'analytics.ai_summary.generated', entity: 'Analytics', metadata: { range: result.metrics?.range } });
  return result;
}
