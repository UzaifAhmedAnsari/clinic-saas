# Phase 5 — Reception Desk and Live Queue

Phase 5 implements the queue/token workflow for checked-in appointments and walk-in patients.

## Completed scope

- Replaced placeholder queue route with a service-based queue workflow.
- Added shared validation schemas for queue creation, status updates, and queue list filters.
- Added `queue.service.ts` with clinic-scoped access checks.
- Added appointment check-in flow that creates or reuses a queue token.
- Added walk-in flow that creates/reuses a patient, creates a checked-in appointment, and creates a token.
- Added queue transition validation for waiting, called, in-consultation, skipped, completed, and cancelled states.
- Added Socket.io emissions for:
  - `queue:updated`
  - `queue:token-called`
  - `queue:token-completed`
  - `appointment:checked-in`
- Added connected reception queue board.
- Added connected walk-in creation form.
- Added doctor next-patient dashboard card.
- Added patient waiting-status dashboard card.
- Added Phase 5 validation tests.

## API behavior

### Check in a confirmed appointment

`POST /api/v1/clinics/:clinicId/queue`

```json
{
  "appointmentId": "appointment_id"
}
```

The API validates clinic access, updates the appointment to `CHECKED_IN`, creates a queue token, and broadcasts live queue events.

### Create a walk-in token

`POST /api/v1/clinics/:clinicId/queue`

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

The API creates or reuses the patient profile, creates a checked-in appointment, creates a token, and broadcasts live queue events.

## Important constraints

- Clinic data remains scoped by `clinicId`.
- Receptionists and clinic admins can create/check in queue tokens.
- Doctors can only manage tokens assigned to their doctor profile.
- Patients can only see their own queue status.
- Completed and cancelled queue tokens cannot be reopened through the normal transition path.

## Verification note

Full dependency installation and project-wide build verification were not completed in this environment because dependency installation timed out. This phase includes code-level implementation and validation tests, but must still be verified locally with:

```bash
npm install
npm run db:generate
npm run type-check
npm run test
npm run build
```
