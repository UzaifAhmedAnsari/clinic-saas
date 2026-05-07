# Phase 7 — Billing and Invoices

Phase 7 implements the billing vertical slice for ClinicOps.

## Included

- Clinic-scoped invoice listing with filters.
- Appointment-linked and standalone invoice creation.
- Invoice line items with subtotal, discount, tax, total, paid amount, and status calculation.
- Payment recording with overpayment protection.
- Automatic invoice status recalculation:
  - `PAID` when paid amount is greater than or equal to total.
  - `PARTIALLY_PAID` when payment exists but balance remains.
  - `ISSUED` or `DRAFT` when no payment exists.
- Invoice PDF download endpoint using a lightweight built-in PDF renderer.
- Patient invoice history with patient-owned access rules.
- Clinic admin and receptionist billing workspaces.
- Phase 7 unit tests for invoice calculation and PDF generation.

## Security and scoping

- Clinic admins and receptionists can create invoices and record payments only for clinics they belong to.
- Super admins can access invoices across clinics.
- Patients can view only their own invoices.
- Doctors are not granted billing-write access.
- Appointment-linked invoices verify that appointment, patient, and clinic match.
- An appointment can have only one invoice.

## Main endpoints

```txt
GET    /api/v1/clinics/:clinicId/invoices
POST   /api/v1/clinics/:clinicId/invoices
GET    /api/v1/invoices/:invoiceId
PATCH  /api/v1/invoices/:invoiceId
POST   /api/v1/invoices/:invoiceId/payments
GET    /api/v1/invoices/:invoiceId/pdf
GET    /api/v1/patients/:patientId/invoices
```

## Manual QA

1. Login as clinic admin.
2. Open `/admin/billing`.
3. Create an invoice for an existing patient.
4. Link a completed appointment when available.
5. Record a partial payment and confirm status changes to `PARTIALLY_PAID`.
6. Record the remaining payment and confirm status changes to `PAID`.
7. Download the PDF.
8. Login as the patient and verify only that patient's invoices appear under `/patient/invoices`.

## Limitations

- The PDF renderer is intentionally lightweight and dependency-free for MVP/demo use.
- Real payment gateway processing remains out of scope.
- Currency is presented as USD in the frontend demo and should be made clinic-configurable later.
