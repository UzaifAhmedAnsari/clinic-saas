# ClinicOps Interview Demo Script

## 1. Problem framing

ClinicOps centralizes clinic operations that are often scattered across spreadsheets, phone calls, paper queues, and manual billing.

## 2. Public booking

Open `/book/northside-family`.

Show:

- clinic profile
- doctors and services
- generated availability slots
- patient request form

Create a pending appointment.

## 3. Reception workflow

Login as:

```txt
reception@clinicops.dev / Password123!
```

Open:

- `/reception/appointments`
- confirm the pending appointment
- check in the patient
- open `/reception/queue`
- call/start/complete queue tokens
- create a walk-in from `/reception/walk-ins`

## 4. Doctor workflow

Login as:

```txt
doctor@clinicops.dev / Password123!
```

Open:

- `/doctor/dashboard`
- `/doctor/schedule`
- `/doctor/appointments`
- consultation screen for assigned appointment

Save notes, generate administrative summary, then complete the appointment.

## 5. Billing workflow

Login as admin or receptionist.

Open:

- `/admin/billing` or `/reception/billing`
- create appointment-linked invoice
- record payment
- download PDF

## 6. Analytics workflow

Login as:

```txt
admin@clinicops.dev / Password123!
```

Open `/admin/reports`.

Show:

- date range filter
- appointment trends
- revenue charts
- doctor volume table
- new vs returning patients
- AI analytics summary

## 7. Platform owner workflow

Login as:

```txt
super@clinicops.dev / Password123!
```

Open:

- `/super-admin/clinics`
- `/super-admin/audit-logs`
- `/super-admin/subscriptions`

Explain tenant isolation, auditability, and what is intentionally not included in MVP.

## 8. Code walkthrough

Show:

- `prisma/schema.prisma`
- `apps/api/src/routes`
- service layers in `apps/api/src/services`
- shared Zod schemas in `packages/shared/src/index.ts`
- Next.js route groups in `apps/web/app`
- Docker/CI files
- Postman collection

## 9. Safety note

Explain that AI summaries are administrative only and must not diagnose, prescribe, or replace clinician judgment.
