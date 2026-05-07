import { InvoiceStatus, Role, type Prisma } from '@prisma/client';
import type { z } from 'zod';
import { invoiceListQuerySchema, invoiceSchema, invoiceUpdateSchema, paymentSchema } from '@clinicops/shared';
import { prisma } from '../db/prisma.js';
import { ApiError } from '../utils/api-error.js';
import { audit } from './audit.service.js';

type RequestUser = NonNullable<Express.Request['user']>;
export type InvoiceInputItem = { description: string; quantity: number; unitPrice: number };
type InvoiceCreateInput = z.infer<typeof invoiceSchema>;
type InvoiceUpdateInput = z.infer<typeof invoiceUpdateSchema>;
type PaymentInput = z.infer<typeof paymentSchema>;
type InvoiceListQuery = z.infer<typeof invoiceListQuerySchema>;

const billingStaffRoles: Role[] = [Role.CLINIC_ADMIN, Role.RECEPTIONIST, Role.SUPER_ADMIN];

const invoiceInclude = {
  clinic: { select: { id: true, name: true, slug: true, address: true, phone: true, email: true } },
  patient: { include: { user: { select: { id: true, name: true, email: true, phone: true } } } },
  appointment: { include: { doctor: { include: { user: { select: { id: true, name: true, email: true } } } }, service: true } },
  items: { orderBy: { id: 'asc' } },
  payments: { orderBy: { createdAt: 'desc' } }
} satisfies Prisma.InvoiceInclude;

function money(value: unknown) {
  return Number(Number(value ?? 0).toFixed(2));
}

function startOfDate(value?: string) {
  if (!value) return undefined;
  const [year = 1970, month = 1, day = 1] = value.split('-').map(Number);
  return new Date(year, month - 1, day, 0, 0, 0, 0);
}

function endOfDate(value?: string) {
  if (!value) return undefined;
  const start = startOfDate(value)!;
  const end = new Date(start);
  end.setDate(start.getDate() + 1);
  return end;
}

export function calculateInvoice(items: InvoiceInputItem[], discount = 0, tax = 0, paidAmount = 0, preferredStatus: InvoiceStatus = InvoiceStatus.ISSUED) {
  const normalizedItems = items.map((item) => ({
    description: item.description.trim(),
    quantity: item.quantity,
    unitPrice: money(item.unitPrice),
    total: money(item.quantity * item.unitPrice)
  }));
  const subtotal = money(normalizedItems.reduce((sum, item) => sum + item.total, 0));
  const safeDiscount = money(discount);
  const safeTax = money(tax);
  const total = money(Math.max(0, subtotal - safeDiscount + safeTax));
  const paid = money(paidAmount);

  let status = preferredStatus;
  if ([InvoiceStatus.CANCELLED, InvoiceStatus.REFUNDED].includes(preferredStatus)) {
    status = preferredStatus;
  } else if (paid >= total && total > 0) {
    status = InvoiceStatus.PAID;
  } else if (paid > 0 && paid < total) {
    status = InvoiceStatus.PARTIALLY_PAID;
  } else if (preferredStatus === InvoiceStatus.DRAFT) {
    status = InvoiceStatus.DRAFT;
  } else {
    status = InvoiceStatus.ISSUED;
  }

  return { items: normalizedItems, subtotal, discount: safeDiscount, tax: safeTax, total, paidAmount: paid, status };
}

async function clinicMember(user: RequestUser, clinicId: string) {
  if (user.role === Role.SUPER_ADMIN) return { role: Role.SUPER_ADMIN };
  return prisma.clinicMember.findUnique({ where: { clinicId_userId: { clinicId, userId: user.id } }, select: { role: true, id: true } });
}

async function requireClinicBillingAccess(user: RequestUser, clinicId: string, staffOnly = false) {
  const clinic = await prisma.clinic.findUnique({ where: { id: clinicId }, select: { id: true, isActive: true } });
  if (!clinic || !clinic.isActive) throw new ApiError(404, 'Clinic not found', 'CLINIC_NOT_FOUND');
  const member = await clinicMember(user, clinicId);
  if (!member) throw new ApiError(403, 'Clinic access denied', 'CLINIC_ACCESS_DENIED');
  if (staffOnly && !billingStaffRoles.includes(member.role)) throw new ApiError(403, 'Billing action is restricted to clinic billing staff', 'BILLING_ROLE_FORBIDDEN');
  return member;
}

async function invoiceWithAccess(user: RequestUser, invoiceId: string, staffOnly = false) {
  const invoice = await prisma.invoice.findUnique({ where: { id: invoiceId }, include: invoiceInclude });
  if (!invoice) throw new ApiError(404, 'Invoice not found', 'INVOICE_NOT_FOUND');

  if (user.role === Role.PATIENT && invoice.patient.userId === user.id && !staffOnly) {
    return { invoice, role: Role.PATIENT };
  }

  const member = await clinicMember(user, invoice.clinicId);
  if (!member) throw new ApiError(403, 'Invoice access denied', 'INVOICE_ACCESS_DENIED');
  if (staffOnly && !billingStaffRoles.includes(member.role)) throw new ApiError(403, 'Billing action is restricted to clinic billing staff', 'BILLING_ROLE_FORBIDDEN');
  if (!staffOnly && member.role === Role.PATIENT && invoice.patient.userId !== user.id) throw new ApiError(403, 'Patients can only view their own invoices', 'INVOICE_PATIENT_SCOPE_DENIED');
  return { invoice, role: member.role };
}

async function validatePatientAndAppointment(clinicId: string, input: Pick<InvoiceCreateInput, 'patientId' | 'appointmentId'>) {
  const patient = await prisma.patientProfile.findUnique({ where: { id: input.patientId }, include: { user: { select: { id: true, name: true, email: true } } } });
  if (!patient) throw new ApiError(404, 'Patient not found', 'PATIENT_NOT_FOUND');
  if (patient.clinicId && patient.clinicId !== clinicId) throw new ApiError(400, 'Patient belongs to another clinic', 'PATIENT_CLINIC_MISMATCH');
  if (!patient.clinicId) {
    await prisma.patientProfile.update({ where: { id: patient.id }, data: { clinicId } });
    await prisma.clinicMember.upsert({ where: { clinicId_userId: { clinicId, userId: patient.userId } }, update: { role: Role.PATIENT }, create: { clinicId, userId: patient.userId, role: Role.PATIENT } });
  }

  if (!input.appointmentId) return { patient, appointment: null };

  const appointment = await prisma.appointment.findUnique({ where: { id: input.appointmentId }, include: { invoice: true } });
  if (!appointment || appointment.clinicId !== clinicId) throw new ApiError(404, 'Appointment not found in this clinic', 'APPOINTMENT_NOT_FOUND');
  if (appointment.patientId !== input.patientId) throw new ApiError(400, 'Appointment patient does not match invoice patient', 'APPOINTMENT_PATIENT_MISMATCH');
  if (appointment.invoice) throw new ApiError(409, 'This appointment already has an invoice', 'APPOINTMENT_ALREADY_INVOICED');
  return { patient, appointment };
}

async function nextInvoiceNumber(clinicId: string) {
  const clinic = await prisma.clinic.findUnique({ where: { id: clinicId }, select: { slug: true } });
  const count = await prisma.invoice.count({ where: { clinicId } });
  const prefix = (clinic?.slug ?? 'clinic').replace(/[^a-z0-9]/gi, '').slice(0, 6).toUpperCase() || 'CLINIC';
  return `${prefix}-${String(count + 1).padStart(5, '0')}`;
}

export async function listInvoicesForUser(user: RequestUser, clinicId: string, rawQuery: Partial<InvoiceListQuery>) {
  const query = invoiceListQuerySchema.parse(rawQuery);
  const member = await requireClinicBillingAccess(user, clinicId);
  const where: Prisma.InvoiceWhereInput = { clinicId };

  if (query.status) where.status = query.status;
  if (query.patientId) where.patientId = query.patientId;
  if (query.dateFrom || query.dateTo) {
    where.createdAt = {
      gte: startOfDate(query.dateFrom),
      lt: query.dateTo ? endOfDate(query.dateTo) : undefined
    };
  }

  if (user.role !== Role.SUPER_ADMIN && member.role === Role.PATIENT) {
    const patient = await prisma.patientProfile.findUnique({ where: { userId: user.id }, select: { id: true } });
    where.patientId = patient?.id ?? '__none__';
  }

  if (query.search) {
    where.OR = [
      { invoiceNumber: { contains: query.search, mode: 'insensitive' } },
      { patient: { user: { name: { contains: query.search, mode: 'insensitive' } } } },
      { patient: { user: { email: { contains: query.search, mode: 'insensitive' } } } }
    ];
  }

  return prisma.invoice.findMany({ where, include: invoiceInclude, orderBy: { createdAt: 'desc' }, take: query.limit });
}

export async function listPatientInvoicesForUser(user: RequestUser, patientId: string) {
  const patient = await prisma.patientProfile.findUnique({ where: { id: patientId }, include: { user: { select: { id: true } } } });
  if (!patient) throw new ApiError(404, 'Patient not found', 'PATIENT_NOT_FOUND');
  if (user.role === Role.PATIENT && patient.userId !== user.id) throw new ApiError(403, 'Patients can only view their own invoices', 'INVOICE_PATIENT_SCOPE_DENIED');
  if (user.role !== Role.SUPER_ADMIN && patient.userId !== user.id) {
    if (!patient.clinicId) throw new ApiError(403, 'Invoice access denied', 'INVOICE_ACCESS_DENIED');
    const member = await clinicMember(user, patient.clinicId);
    if (!member || ![Role.CLINIC_ADMIN, Role.RECEPTIONIST].includes(member.role)) throw new ApiError(403, 'Invoice access denied', 'INVOICE_ACCESS_DENIED');
  }
  return prisma.invoice.findMany({ where: { patientId }, include: invoiceInclude, orderBy: { createdAt: 'desc' } });
}

export async function getInvoiceForUser(user: RequestUser, invoiceId: string) {
  return (await invoiceWithAccess(user, invoiceId)).invoice;
}

export async function createInvoiceForUser(user: RequestUser, clinicId: string, rawInput: InvoiceCreateInput) {
  const input = invoiceSchema.parse(rawInput);
  await requireClinicBillingAccess(user, clinicId, true);
  await validatePatientAndAppointment(clinicId, input);
  const totals = calculateInvoice(input.items, input.discount, input.tax, 0, input.status as InvoiceStatus);
  const invoiceNumber = await nextInvoiceNumber(clinicId);

  const invoice = await prisma.invoice.create({
    data: {
      clinicId,
      patientId: input.patientId,
      appointmentId: input.appointmentId,
      invoiceNumber,
      status: totals.status,
      subtotal: totals.subtotal,
      discount: totals.discount,
      tax: totals.tax,
      total: totals.total,
      paidAmount: 0,
      items: { create: totals.items }
    },
    include: invoiceInclude
  });

  await audit({ userId: user.id, clinicId, action: 'billing.invoice_created', entity: 'Invoice', entityId: invoice.id, metadata: { invoiceNumber: invoice.invoiceNumber, appointmentId: input.appointmentId } });
  return invoice;
}

export async function updateInvoiceForUser(user: RequestUser, invoiceId: string, rawInput: InvoiceUpdateInput) {
  const input = invoiceUpdateSchema.parse(rawInput);
  const { invoice } = await invoiceWithAccess(user, invoiceId, true);
  if ([InvoiceStatus.PAID, InvoiceStatus.CANCELLED, InvoiceStatus.REFUNDED].includes(invoice.status) && (input.items || input.discount !== undefined || input.tax !== undefined)) {
    throw new ApiError(400, 'Paid, cancelled, or refunded invoices cannot have financial lines edited', 'INVOICE_LOCKED');
  }

  const nextItems = input.items ?? invoice.items.map((item) => ({ description: item.description, quantity: item.quantity, unitPrice: Number(item.unitPrice) }));
  const nextDiscount = input.discount ?? Number(invoice.discount);
  const nextTax = input.tax ?? Number(invoice.tax);
  const preferredStatus = (input.status ?? invoice.status) as InvoiceStatus;
  const totals = calculateInvoice(nextItems, nextDiscount, nextTax, Number(invoice.paidAmount), preferredStatus);

  const updated = await prisma.$transaction(async (tx) => {
    if (input.items) {
      await tx.invoiceItem.deleteMany({ where: { invoiceId: invoice.id } });
    }
    return tx.invoice.update({
      where: { id: invoice.id },
      data: {
        status: totals.status,
        subtotal: totals.subtotal,
        discount: totals.discount,
        tax: totals.tax,
        total: totals.total,
        paidAmount: totals.paidAmount,
        ...(input.items ? { items: { create: totals.items } } : {})
      },
      include: invoiceInclude
    });
  });

  await audit({ userId: user.id, clinicId: invoice.clinicId, action: 'billing.invoice_updated', entity: 'Invoice', entityId: invoice.id, metadata: { invoiceNumber: invoice.invoiceNumber } });
  return updated;
}

export async function recordPaymentForUser(user: RequestUser, invoiceId: string, rawInput: PaymentInput) {
  const input = paymentSchema.parse(rawInput);
  const { invoice } = await invoiceWithAccess(user, invoiceId, true);
  if ([InvoiceStatus.CANCELLED, InvoiceStatus.REFUNDED].includes(invoice.status)) throw new ApiError(400, 'Cannot record a payment against this invoice status', 'INVOICE_NOT_PAYABLE');
  const remaining = money(Number(invoice.total) - Number(invoice.paidAmount));
  if (input.amount > remaining) throw new ApiError(400, 'Payment exceeds remaining invoice balance', 'PAYMENT_EXCEEDS_BALANCE');

  const updated = await prisma.$transaction(async (tx) => {
    await tx.payment.create({ data: { invoiceId: invoice.id, amount: input.amount, method: input.method, reference: input.reference } });
    const payments = await tx.payment.findMany({ where: { invoiceId: invoice.id }, select: { amount: true } });
    const paidAmount = money(payments.reduce((sum, payment) => sum + Number(payment.amount), 0));
    const status = paidAmount >= Number(invoice.total) ? InvoiceStatus.PAID : InvoiceStatus.PARTIALLY_PAID;
    return tx.invoice.update({ where: { id: invoice.id }, data: { paidAmount, status }, include: invoiceInclude });
  });

  await audit({ userId: user.id, clinicId: invoice.clinicId, action: 'billing.payment_recorded', entity: 'Payment', entityId: invoice.id, metadata: { invoiceNumber: invoice.invoiceNumber, amount: input.amount, method: input.method } });
  return updated;
}

function escapePdfText(value: string) {
  return value.replace(/[\\()]/g, (match) => `\\${match}`).replace(/[\r\n]+/g, ' ');
}

export function renderInvoicePdf(invoice: Awaited<ReturnType<typeof getInvoiceForUser>>) {
  const lines = [
    `ClinicOps Invoice ${invoice.invoiceNumber}`,
    `Clinic: ${invoice.clinic.name}`,
    invoice.clinic.address ? `Address: ${invoice.clinic.address}` : '',
    `Patient: ${invoice.patient.user.name} (${invoice.patient.user.email})`,
    `Status: ${invoice.status}`,
    `Created: ${new Date(invoice.createdAt).toLocaleDateString()}`,
    '',
    'Items:',
    ...invoice.items.map((item) => `${item.description}  x${item.quantity}  ${Number(item.unitPrice).toFixed(2)} = ${Number(item.total).toFixed(2)}`),
    '',
    `Subtotal: ${Number(invoice.subtotal).toFixed(2)}`,
    `Discount: ${Number(invoice.discount).toFixed(2)}`,
    `Tax: ${Number(invoice.tax).toFixed(2)}`,
    `Total: ${Number(invoice.total).toFixed(2)}`,
    `Paid: ${Number(invoice.paidAmount).toFixed(2)}`,
    `Balance: ${(Number(invoice.total) - Number(invoice.paidAmount)).toFixed(2)}`
  ].filter(Boolean).slice(0, 36);

  const textOps = [`BT`, `/F1 12 Tf`, `50 760 Td`, ...lines.flatMap((line, index) => index === 0 ? [`(${escapePdfText(line)}) Tj`] : [`0 -18 Td`, `(${escapePdfText(line)}) Tj`]), `ET`].join('\n');
  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>\nendobj\n',
    `4 0 obj\n<< /Length ${Buffer.byteLength(textOps)} >>\nstream\n${textOps}\nendstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n'
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const object of objects) {
    offsets.push(Buffer.byteLength(pdf));
    pdf += object;
  }
  const xrefOffset = Buffer.byteLength(pdf);
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets.slice(1)) pdf += `${String(offset).padStart(10, '0')} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return Buffer.from(pdf);
}
