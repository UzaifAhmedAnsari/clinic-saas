# ClinicOps API Reference

Base URL: `/api/v1`

All protected routes require:

```txt
Authorization: Bearer <access_token>
```

API error envelope:

```json
{
  "success": false,
  "message": "Human readable message",
  "code": "APPOINTMENT_CONFLICT",
  "details": {}
}
```

## Auth

- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/logout`
- `GET /auth/me`
- `POST /auth/refresh`
- `POST /auth/forgot-password`
- `POST /auth/reset-password`

## Clinics and members

- `GET /clinics`
- `POST /clinics`
- `GET /clinics/:clinicId`
- `PATCH /clinics/:clinicId`
- `DELETE /clinics/:clinicId`
- `GET /clinics/:clinicId/stats`
- `GET /clinics/:clinicId/members`
- `POST /clinics/:clinicId/members`
- `PATCH /clinics/:clinicId/members/:memberId`
- `DELETE /clinics/:clinicId/members/:memberId`

### Clinic/member authorization notes

- `GET /clinics` returns all active clinics for `SUPER_ADMIN`; all other roles only receive clinics where they have `ClinicMember` access.
- `POST /clinics` is platform-admin only.
- `PATCH /clinics/:clinicId` requires `SUPER_ADMIN` or `CLINIC_ADMIN` membership for that clinic.
- `POST/PATCH/DELETE /clinics/:clinicId/members` requires clinic-admin access for the target clinic.
- Member operations are scoped by both `clinicId` and `memberId`; a member record from another clinic cannot be updated through the wrong tenant route.
- A clinic must keep at least one `CLINIC_ADMIN`.
- `SUPER_ADMIN` cannot be assigned as a clinic member role.

## Doctors, services, and availability

- `GET /clinics/:clinicId/doctors?includeInactive=true&q=term`
- `POST /clinics/:clinicId/doctors`
- `GET /doctors/:doctorId`
- `PATCH /doctors/:doctorId`
- `DELETE /doctors/:doctorId` soft-deactivates the doctor profile
- `GET /clinics/:clinicId/services?includeInactive=true`
- `POST /clinics/:clinicId/services`
- `PATCH /clinics/:clinicId/services/:serviceId`
- `DELETE /clinics/:clinicId/services/:serviceId` soft-deactivates the service
- `GET /doctors/:doctorId/availability`
- `POST /doctors/:doctorId/availability`
- `PATCH /doctors/:doctorId/availability/:availabilityId`
- `DELETE /doctors/:doctorId/availability/:availabilityId`
- `GET /doctors/:doctorId/slots?date=YYYY-MM-DD&serviceId=:serviceId`

### Phase 3 authorization and validation notes

- Doctor list and service list are scoped by `clinicId` using clinic membership checks.
- Doctor creation requires `SUPER_ADMIN` or `CLINIC_ADMIN` for the target clinic.
- A doctor can manage their own availability; clinic admins can manage doctors inside their clinic.
- Availability blocks reject invalid time ranges and overlapping active blocks on the same day.
- Slot generation uses the selected service duration when `serviceId` is provided; otherwise it falls back to `durationMins` or 30 minutes.
- Inactive doctors and inactive services are excluded from default lists and rejected for slot/service use.

## Patients, appointments, queue, visits, billing, analytics, AI

The Postman collection includes folders for Auth, Clinics, Members, Doctors, Patients, Appointments, Queue, Visit Notes, Billing, Analytics, and AI.

## Phase 4 appointment booking endpoints

### Public booking

```txt
GET  /api/v1/public/clinics/:clinicSlug/booking-options
GET  /api/v1/public/doctors/:doctorId/slots?date=YYYY-MM-DD&serviceId=:serviceId
POST /api/v1/public/clinics/:clinicSlug/appointments
```

Public appointment request body:

```json
{
  "patientName": "Ava Patient",
  "patientEmail": "ava@example.com",
  "patientPhone": "+1 555 0101",
  "doctorId": "{{doctor_id}}",
  "serviceId": "{{service_id}}",
  "startTime": "2026-05-05T16:00:00.000Z",
  "reason": "General consultation"
}
```

### Protected appointments

```txt
GET    /api/v1/clinics/:clinicId/appointments?status=CONFIRMED&limit=50
POST   /api/v1/clinics/:clinicId/appointments
POST   /api/v1/clinics/:clinicId/appointments/self
GET    /api/v1/appointments/:appointmentId
PATCH  /api/v1/appointments/:appointmentId/status
PATCH  /api/v1/appointments/:appointmentId/reschedule
DELETE /api/v1/appointments/:appointmentId
```

Role scoping:

- Clinic admin/receptionist can see and manage clinic appointments.
- Doctor can see assigned appointments and move them into consultation/completed.
- Patient can see own appointments and cancel/reschedule future appointments.
- Super admin can read platform-scoped appointment data.

Conflict rules:

- Active blocking statuses are `CONFIRMED`, `CHECKED_IN`, and `IN_CONSULTATION`.
- Pending requests do not block a slot until staff confirms them.
- Cancelled/no-show appointments free the slot.


## Phase 5 queue endpoints

### List clinic queue

`GET /api/v1/clinics/:clinicId/queue`

Query parameters:

- `status` — optional queue status filter.
- `includeCompleted` — defaults to `false`.
- `date` — optional `YYYY-MM-DD`, defaults to today.
- `limit` — defaults to `50`, max `100`.

### Check in an appointment or create walk-in

`POST /api/v1/clinics/:clinicId/queue`

Appointment check-in body:

```json
{ "appointmentId": "appointment_id" }
```

Walk-in body:

```json
{
  "doctorId": "doctor_id",
  "serviceId": "service_id",
  "patientName": "Walk In Patient",
  "patientEmail": "walkin@example.com",
  "patientPhone": "+15555550123",
  "reason": "Walk-in visit"
}
```

### Update queue status

`PATCH /api/v1/queue/:queueTokenId/status`

```json
{ "status": "SKIPPED" }
```

### Call token

`POST /api/v1/queue/:queueTokenId/call`

### Start consultation handoff

`POST /api/v1/queue/:queueTokenId/start-consultation`

### Complete token

`POST /api/v1/queue/:queueTokenId/complete`

Socket events emitted:

- `queue:updated`
- `queue:token-called`
- `queue:token-completed`
- `appointment:checked-in`


## Phase 6 consultation records and patient history

### Visit notes

- `POST /api/v1/appointments/:appointmentId/visit-note` — assigned doctor saves or updates consultation notes. Optional `completeAppointment` completes the appointment and linked queue token.
- `GET /api/v1/appointments/:appointmentId/visit-note` — authorized users read the note. Patients and receptionists receive patient-safe summaries without raw doctor notes.
- `PATCH /api/v1/visit-notes/:visitNoteId` — assigned doctor updates a note.
- `POST /api/v1/visit-notes/:visitNoteId/ai-summary` — assigned doctor or clinic admin generates an administrative AI summary.

### Patient history and files

- `GET /api/v1/patients/:patientId/visits` — patient timeline with role-shaped note visibility.
- `POST /api/v1/patients/:patientId/files` — multipart upload with field `file` for non-sensitive demo reports/documents.
- `GET /api/v1/patients/:patientId/files` — list files visible to the requesting user.
- `DELETE /api/v1/files/:fileId` — remove a demo file when authorized.

## Phase 7 billing endpoints

### List clinic invoices

`GET /api/v1/clinics/:clinicId/invoices`

Query params: `status`, `patientId`, `search`, `dateFrom`, `dateTo`, `limit`.

Access: super admin, clinic admin, receptionist, and patient members. Patient members are scoped to their own invoices.

### Create invoice

`POST /api/v1/clinics/:clinicId/invoices`

```json
{
  "patientId": "patient_id",
  "appointmentId": "optional_appointment_id",
  "discount": 0,
  "tax": 5,
  "status": "ISSUED",
  "items": [
    { "description": "Consultation", "quantity": 1, "unitPrice": 80 }
  ]
}
```

Access: super admin, clinic admin, receptionist.

### Record payment

`POST /api/v1/invoices/:invoiceId/payments`

```json
{
  "amount": 50,
  "method": "Cash",
  "reference": "optional"
}
```

The API rejects payments above the remaining balance and recalculates invoice status.

### Download invoice PDF

`GET /api/v1/invoices/:invoiceId/pdf`

Returns `application/pdf`.

## Phase 8 AI workflow endpoints

### Generate consultation summary

```txt
POST /api/v1/ai/consultation-summary
```

Body options:

```json
{ "visitNoteId": "note_id" }
```

or:

```json
{ "clinicId": "clinic_id", "input": "Existing doctor/admin notes only" }
```

Only super admins, clinic admins, or the assigned doctor may generate consultation-note summaries. Output is structured and stored in `AiLog`; visit-note summaries also update `VisitNote.aiSummary`.

### Generate admin insights

```txt
POST /api/v1/ai/admin-insights
```

```json
{ "clinicId": "clinic_id", "dateFrom": "2026-05-01", "dateTo": "2026-05-04", "includeFinancials": true }
```

Uses appointment, queue, and invoice metrics only. No medical guidance is produced.

### Generate patient-safe summary

```txt
POST /api/v1/ai/patient-safe-summary
```

```json
{ "visitNoteId": "note_id" }
```

Returns a patient-safe administrative summary and the required disclaimer.

### List AI logs

```txt
GET /api/v1/clinics/:clinicId/ai/logs?feature=admin-insights&limit=25
```

Clinic admins can review recent AI activity for their clinic.

## Phase 9 analytics and reports endpoints

All analytics endpoints require authentication and clinic access.

### Overview

```txt
GET /api/v1/clinics/:clinicId/analytics/overview?dateFrom=2026-05-01&dateTo=2026-05-06
```

Returns summary stat cards, appointment status counts, patient mix, wait time, and revenue totals when the role is allowed to view financials.

### Appointment analytics

```txt
GET /api/v1/clinics/:clinicId/analytics/appointments?dateFrom=2026-05-01&dateTo=2026-05-06&status=COMPLETED
```

Returns daily appointment series, status distribution, cancellation/no-show rates, and new vs returning patient counts.

### Revenue analytics

```txt
GET /api/v1/clinics/:clinicId/analytics/revenue?dateFrom=2026-05-01&dateTo=2026-05-06
```

Access: `SUPER_ADMIN` and `CLINIC_ADMIN` only. Returns daily billed/paid/outstanding revenue, invoice status distribution, top line items, collection rate, and average invoice value.

### Doctor analytics

```txt
GET /api/v1/clinics/:clinicId/analytics/doctors?dateFrom=2026-05-01&dateTo=2026-05-06
```

Returns doctor volume, completed appointments, unique patients, completion/cancellation rates, average consultation minutes, and revenue when permitted.

### AI analytics summary

```txt
POST /api/v1/clinics/:clinicId/analytics/ai-summary
```

```json
{
  "dateFrom": "2026-05-01",
  "dateTo": "2026-05-06",
  "includeFinancials": true
}
```

Access: `SUPER_ADMIN` and `CLINIC_ADMIN`. Uses operational metrics only and returns safe administrative insights.

## Phase 10 staff and audit endpoints

### Receptionists

```txt
GET  /api/v1/clinics/:clinicId/receptionists
POST /api/v1/clinics/:clinicId/receptionists
```

`POST` body:

```json
{
  "name": "Front Desk 4",
  "email": "frontdesk4@clinicops.dev",
  "phone": "+1 555 0404"
}
```

The API creates or reuses a user and assigns the `RECEPTIONIST` clinic member role. Access is clinic-scoped and limited to clinic admins or super admins.

### Audit logs

```txt
GET /api/v1/audit-logs?limit=50
GET /api/v1/clinics/:clinicId/audit-logs?limit=50
```

- `/audit-logs` is Super Admin only.
- `/clinics/:clinicId/audit-logs` is clinic-admin scoped.
- Optional filters: `action`, `entity`, `limit`.

## Phase 12 — SaaS expansion endpoints

### Password recovery

```txt
POST /api/v1/auth/forgot-password
POST /api/v1/auth/reset-password
POST /api/v1/auth/social-intent
```

### Support and sales

```txt
POST /api/v1/support/chat
POST /api/v1/support/contact-sales
POST /api/v1/support/workspace-chat
```

### Email templates

```txt
GET /api/v1/email-templates
GET /api/v1/email-templates/:key/preview
```

### Payments and subscriptions

```txt
GET  /api/v1/billing/plans
POST /api/v1/billing/checkout-sessions
GET  /api/v1/billing/checkout-sessions/:sessionId
POST /api/v1/billing/checkout-sessions/:sessionId/complete
GET  /api/v1/clinics/:clinicId/subscriptions
POST /api/v1/webhooks/stripe
```
