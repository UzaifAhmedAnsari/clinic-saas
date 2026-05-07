# Phase 6 — Consultation Records and Patient History

Phase 6 adds the consultation-record vertical slice for ClinicOps.

## Implemented

- Service-layer consultation authorization in `apps/api/src/services/consultation.service.ts`
- Doctor-only consultation note creation and update
- Appointment completion from consultation note save
- Queue token completion when consultation is completed
- Patient-safe visit-note shaping for patients and receptionists
- Clinic admin / assigned doctor AI summary generation
- Medical file upload, list, and delete for non-sensitive demo files
- Static serving of uploaded demo files under `/uploads`
- Doctor consultation workspace at `/doctor/consultations/[appointmentId]`
- Doctor patient record timeline at `/doctor/patients/[patientId]`
- Patient visit history at `/patient/visits`
- Phase 6 service tests in `consultation-phase6.test.ts`

## Safety boundary

AI summaries are administrative only. The service appends this disclaimer to AI summaries:

> This is an administrative summary only and not medical advice. Please consult your doctor for medical guidance.

Do not upload real patient-sensitive files in this portfolio demo.

## Verification checklist

1. Log in as receptionist and check in a confirmed appointment.
2. Log in as doctor and open `/doctor/consultations/:appointmentId`.
3. Save consultation notes.
4. Generate an administrative AI summary.
5. Mark the consultation complete.
6. Confirm the appointment status changes to `COMPLETED`.
7. Confirm the linked queue token changes to `COMPLETED`.
8. Open the patient record and verify visit timeline and files.
9. Log in as patient and verify only patient-safe summary content appears.
