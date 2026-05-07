import { InvoiceStatus } from '@prisma/client';
import { describe, expect, it } from 'vitest';
import { calculateInvoice, renderInvoicePdf } from '../services/invoices.service.js';

describe('calculateInvoice', () => {
  it('calculates subtotal, total, and partial payment status', () => {
    const invoice = calculateInvoice([{ description: 'Consultation', quantity: 2, unitPrice: 50 }], 10, 5, 40);
    expect(invoice.subtotal).toBe(100);
    expect(invoice.total).toBe(95);
    expect(invoice.status).toBe(InvoiceStatus.PARTIALLY_PAID);
  });

  it('marks fully paid invoices as paid', () => {
    const invoice = calculateInvoice([{ description: 'Lab report', quantity: 1, unitPrice: 35 }], 0, 0, 35);
    expect(invoice.paidAmount).toBe(35);
    expect(invoice.status).toBe(InvoiceStatus.PAID);
  });

  it('preserves draft status when no payment exists', () => {
    const invoice = calculateInvoice([{ description: 'Consultation', quantity: 1, unitPrice: 80 }], 0, 0, 0, InvoiceStatus.DRAFT);
    expect(invoice.status).toBe(InvoiceStatus.DRAFT);
  });

  it('produces a valid PDF buffer header for invoice downloads', () => {
    const buffer = renderInvoicePdf({
      id: 'inv_1',
      clinicId: 'clinic_1',
      patientId: 'patient_1',
      appointmentId: null,
      invoiceNumber: 'DEMO-00001',
      status: InvoiceStatus.ISSUED,
      subtotal: 100,
      discount: 10,
      tax: 5,
      total: 95,
      paidAmount: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
      clinic: { id: 'clinic_1', name: 'Demo Clinic', slug: 'demo-clinic', address: 'Main Road', phone: null, email: null },
      patient: { id: 'patient_1', userId: 'user_1', clinicId: 'clinic_1', dateOfBirth: null, gender: null, address: null, emergencyContact: null, createdAt: new Date(), updatedAt: new Date(), user: { id: 'user_1', name: 'Patient Demo', email: 'patient@example.com', phone: null } },
      appointment: null,
      items: [{ id: 'item_1', invoiceId: 'inv_1', description: 'Consultation', quantity: 1, unitPrice: 100, total: 100 }],
      payments: []
    } as any);
    expect(buffer.toString('utf8', 0, 8)).toBe('%PDF-1.4');
  });
});
