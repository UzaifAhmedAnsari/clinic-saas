# Phase 4 — Appointment booking vertical slice

## Scope completed

Phase 4 connects the appointment flow across API and UI:

- Public clinic booking options by clinic slug.
- Public appointment request creation with patient upsert and pending status.
- Authenticated patient self-booking without exposing arbitrary `patientId` assignment.
- Clinic staff appointment creation through the documented clinic endpoint.
- Doctor availability and existing confirmed/check-in/in-consultation appointment conflict prevention.
- Clinic/doctor/patient/service consistency checks before booking.
- Appointment list API scoped by role:
  - clinic admin/receptionist see clinic appointments;
  - doctors see assigned appointments;
  - patients see their own appointments.
- Status transitions for reception/admin, doctors, and patients.
- Reschedule endpoint with availability and overlap checks.
- Completed appointment delete protection.
- Connected UI for public booking, patient booking, admin appointments, reception appointments, doctor appointments, and patient appointments.

## New/updated API endpoints

```txt
GET    /api/v1/public/clinics/:clinicSlug/booking-options
GET    /api/v1/public/doctors/:doctorId/slots?date=YYYY-MM-DD&serviceId=:serviceId
POST   /api/v1/public/clinics/:clinicSlug/appointments
GET    /api/v1/clinics/:clinicId/appointments
POST   /api/v1/clinics/:clinicId/appointments
POST   /api/v1/clinics/:clinicId/appointments/self
GET    /api/v1/appointments/:appointmentId
PATCH  /api/v1/appointments/:appointmentId/status
PATCH  /api/v1/appointments/:appointmentId/reschedule
DELETE /api/v1/appointments/:appointmentId
```

## Business rules implemented

- Appointment time must be inside the doctor weekly availability.
- Confirmed, checked-in, and in-consultation appointments block overlapping slots.
- Pending appointments do not block slots until confirmed.
- Cancelled and no-show appointments free the slot.
- Patient self-booking creates pending appointment requests.
- Public booking creates/updates a demo patient and creates a pending appointment.
- Patients can only cancel or reschedule their own future appointments.
- Doctors can only manage assigned appointment consultation status.
- Staff cannot complete appointments through the status endpoint; completion belongs to consultation workflow.

## UI pages connected

```txt
/book/[clinicSlug]
/patient/book-appointment
/patient/appointments
/admin/appointments
/reception/appointments
/doctor/appointments
```

## Manual QA flow

1. Seed the database.
2. Visit `/book/northside-family`.
3. Choose doctor, service, date, slot, and submit a patient request.
4. Login as `reception@clinicops.dev`.
5. Open `/reception/appointments` and confirm the pending request.
6. Attempt to book another appointment for the same doctor/time and verify conflict handling.
7. Check in the appointment from reception.
8. Login as `doctor@clinicops.dev` and open `/doctor/appointments`.
9. Move the assigned appointment into consultation.
10. Login as `patient@clinicops.dev` and verify `/patient/appointments` shows only that patient’s own records.
