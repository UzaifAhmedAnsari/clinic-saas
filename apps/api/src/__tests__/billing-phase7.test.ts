import { InvoiceStatus } from '@prisma/client';
import { describe, expect, it } from 'vitest';
import { calculateInvoice } from '../services/invoices.service.js';

describe('Phase 7 billing rules', () => {
  it('calculates multi-line invoices with discount and tax', () => {
    const result = calculateInvoice([
      { description: 'Consultation', quantity: 1, unitPrice: 75 },
      { description: 'X-ray review', quantity: 2, unitPrice: 25 }
    ], 10, 8);

    expect(result.subtotal).toBe(125);
    expect(result.total).toBe(123);
    expect(result.status).toBe(InvoiceStatus.ISSUED);
  });

  it('does not allow negative totals', () => {
    const result = calculateInvoice([{ description: 'Adjustment', quantity: 1, unitPrice: 15 }], 100, 0);
    expect(result.total).toBe(0);
  });
});
