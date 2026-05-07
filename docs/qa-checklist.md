# ClinicOps Manual QA Checklist

## Auth

- Register validation blocks invalid email and weak password.
- Login succeeds with demo accounts.
- Invalid login shows clean error.
- Protected API routes reject missing token.
- Wrong role is rejected on restricted API routes.

## Clinic admin

- Create clinic as Super Admin.
- Clinic Admin cannot access another clinic.
- Add doctor, receptionist, and patient members.
- Settings page handles loading, empty, error, and success states.

## Doctor

- Doctor sees today's appointments.
- Doctor opens a consultation.
- Doctor saves visit notes.
- AI administrative summary includes disclaimer.
- Completing consultation updates appointment and queue status.

## Receptionist

- Confirm pending appointments.
- Check in confirmed appointment.
- Create walk-in queue token.
- Call and complete tokens.
- Invoice quick action opens billing flow.

## Patient

- Book appointment request.
- View own appointments.
- View patient-safe visit summaries only.
- View own invoices.

## Billing

- Invoice subtotal equals item totals.
- Total equals subtotal minus discount plus tax.
- Payment changes status to partially paid or paid.
- Invoice PDF endpoint downloads a file.

## Responsive UI

- Sidebar collapses to mobile bottom navigation.
- Tables remain usable on small screens.
- Forms show disabled states while submitting.

## Phase 2 tenant and member scoping

- Super Admin can open `/super-admin/clinics`, create a clinic, search clinics, and open a clinic detail page.
- Clinic slug validation rejects uppercase letters, spaces, and punctuation.
- Clinic Admin can open `/admin/settings` and only sees clinics where their account is a member.
- Clinic Admin can update their own clinic settings but cannot update another clinic by changing the URL/API `clinicId`.
- Clinic Admin can add an existing user as `DOCTOR`, `RECEPTIONIST`, `PATIENT`, or `CLINIC_ADMIN`.
- Attempting to assign `SUPER_ADMIN` as a clinic member role is rejected.
- Removing or demoting the final `CLINIC_ADMIN` for a clinic is rejected.
- Updating/deleting a member ID from another clinic through the current clinic route returns an error.
- Clinic stats cards load real counts from `/clinics/:clinicId/stats`.


## Phase 3 doctors, services, and availability

- Clinic Admin can open `/admin/doctors` and see real doctor/service counts from the API.
- Clinic Admin can create a doctor; the API creates the `User`, `DoctorProfile`, and clinic member record together.
- Creating a doctor with an email that already has a doctor profile returns a clear duplicate-profile error.
- Clinic Admin can create, edit, and deactivate services.
- Doctor list search filters by name, email, and specialization.
- Clinic Admin can edit doctor specialization, fee, and active status.
- Clinic Admin can add weekly availability blocks with day, start time, end time, and slot size.
- Availability creation rejects end times before start times.
- Availability creation/update rejects overlapping active blocks on the same day.
- Deleting availability removes it from the weekly schedule view.
- Slot preview returns available/booked slots for a selected date and service duration.
- Doctor user can open `/doctor/schedule` and manage their own availability only.
- Cross-clinic doctor/service updates are blocked by API authorization.

## Phase 4 appointment checklist

- [ ] Public `/book/northside-family` loads clinic, doctors, services, and available slots.
- [ ] Public appointment request creates a `PENDING` appointment.
- [ ] Patient self-booking creates only the logged-in patient’s own appointment.
- [ ] Receptionist can confirm a pending appointment.
- [ ] Receptionist/admin can cancel a non-completed appointment.
- [ ] Receptionist can check in a confirmed appointment.
- [ ] Doctor sees only assigned appointments.
- [ ] Doctor can move assigned appointment into consultation.
- [ ] Patient appointment page shows only own records.
- [ ] Patient can cancel only own future appointment.
- [ ] Double booking the same doctor/time is blocked after confirmation.
- [ ] Appointment outside doctor availability is rejected.
- [ ] Reschedule validates availability and overlap rules.
- [ ] Completed appointment cannot be deleted.
- [ ] Empty, loading, error, and disabled-submit states are visible in appointment UI.


## Phase 5 queue checklist

- [ ] Receptionist can check in a confirmed appointment and receive a queue token.
- [ ] Checking in the same appointment twice reuses the active token instead of creating duplicates.
- [ ] Receptionist can create a walk-in patient token.
- [ ] Walk-in creation creates or reuses the patient account/profile.
- [ ] Queue board shows waiting, called, in-consultation, skipped, completed, and cancelled states.
- [ ] Calling a token emits `queue:token-called` and refreshes connected clients.
- [ ] Starting consultation updates queue and appointment status.
- [ ] Completing a token emits `queue:token-completed`.
- [ ] Doctor only sees queue tokens assigned to their doctor profile.
- [ ] Patient only sees their own queue token status.
- [ ] Queue board handles empty, loading, and error states.
- [ ] Walk-in form validates missing patient/doctor data.
- [ ] Mobile layout remains usable for queue board and walk-in form.


## Phase 6 consultation checklist

- [ ] Assigned doctor can open an in-consultation appointment.
- [ ] Assigned doctor can save consultation notes.
- [ ] Non-assigned doctor cannot save notes.
- [ ] Saving with `completeAppointment` marks appointment completed.
- [ ] Linked queue token is completed.
- [ ] Clinic admin can generate AI administrative summary.
- [ ] Patient can view own visit history.
- [ ] Patient cannot see raw doctor notes.
- [ ] Receptionist sees limited patient-safe summaries.
- [ ] Demo file upload accepts only allowed MIME types under 5 MB.
- [ ] Unauthorized users cannot access another clinic patient history.

## Phase 7 billing QA

- [ ] Clinic admin can list clinic invoices.
- [ ] Receptionist can create a standalone invoice for a patient.
- [ ] Receptionist can create an appointment-linked invoice.
- [ ] API rejects appointment invoice when patient and appointment do not match.
- [ ] API rejects duplicate invoice for the same appointment.
- [ ] Discount and tax recalculate total correctly.
- [ ] Partial payment changes invoice status to `PARTIALLY_PAID`.
- [ ] Full payment changes invoice status to `PAID`.
- [ ] API rejects overpayment.
- [ ] Paid invoice line items cannot be edited.
- [ ] Patient can view only own invoices.
- [ ] Invoice PDF downloads from staff and patient portals.

## Phase 8 AI checklist

- [ ] Admin insights generate from `/admin/reports` with a selected clinic and date range.
- [ ] Admin insights do not include diagnosis, medication, or medical advice.
- [ ] AI logs show the feature, provider, actor, and timestamp.
- [ ] Doctor can generate a consultation administrative summary after saving a visit note.
- [ ] Patient-safe summaries include the exact medical-advice disclaimer.
- [ ] Patient/receptionist views do not expose raw doctor notes.
- [ ] Cross-clinic AI requests return 403.
- [ ] App works when `AI_PROVIDER=mock` and no provider API key exists.

## Phase 9 analytics QA

- [ ] Clinic admin can open `/admin/reports` and see real analytics cards.
- [ ] Date range filter updates appointment, revenue, and doctor charts.
- [ ] Appointment status chart matches `/analytics/overview` counts.
- [ ] Revenue trend hides for roles without financial permissions.
- [ ] Doctor analytics table sorts high-volume doctors first.
- [ ] Doctor account is scoped to their own doctor analytics.
- [ ] Patient account receives 403 for clinic analytics endpoints.
- [ ] Average wait time uses called queue-token timestamps.
- [ ] New vs returning patient mix changes with date range.
- [ ] Admin-only analytics AI summary generates from selected metrics.

## Phase 10 final polish QA

- [ ] `npm run verify:phase10` passes.
- [ ] `npm run lint` passes after dependencies are installed.
- [ ] `npm run type-check` passes after dependencies are installed.
- [ ] `npm test` passes after dependencies are installed.
- [ ] `npm run build` passes after dependencies are installed.
- [ ] README setup steps allow a fresh developer to run the project.
- [ ] Demo seed accounts can all login with `Password123!`.
- [ ] Super Admin can open `/super-admin/audit-logs` and see seeded/new audit events.
- [ ] Clinic Admin can open `/admin/receptionists` and create/review receptionists.
- [ ] Clinic Admin can open `/admin/patients` and create/review patients.
- [ ] Receptionist can open `/reception/patients` and create/review patients.
- [ ] Patient can open `/patient/profile` and see profile/recent appointments.
- [ ] `/admin/doctors/new` no longer shows a generic placeholder.
- [ ] `docker-compose.prod.yml` is present and documents production-style services.
- [ ] `apps/web/Dockerfile` exists for frontend container build.
- [ ] Postman collection includes Auth, Clinics, Members, Doctors, Patients, Appointments, Queue, Visit Notes, Billing, Analytics, and AI folders.
- [ ] Screenshots checklist is present in `docs/screenshots.md`.
- [ ] Demo script is present in `docs/demo-script.md`.
- [ ] Known limitations are clearly stated in README.

## Phase 12 QA checklist

- Public homepage feels product-grade and no longer reads like a portfolio/demo page.
- Header includes Product, Solutions, Integrations, Customers, Pricing, Resources, Sign in, Sales, and booking CTAs.
- Footer includes product, company, resource, workspace, and social-style links.
- `/solutions`, `/integrations`, `/enterprise`, `/help`, `/resources`, `/resources/email-templates`, and `/blog` render correctly.
- Login page shows social provider buttons and handles unconfigured providers gracefully.
- Forgot password creates a local reset preview link.
- Reset password updates the password once and rejects reused/expired tokens.
- Support chat widget answers product questions on public pages and app workspaces.
- Contact sales form persists a sales support message.
- Super Admin subscription page can create a mock Stripe checkout session.
- Mock checkout page can complete the checkout session.
- Email template preview endpoints return subject, plaintext, and HTML.
