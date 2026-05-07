# Phase 3 — Doctors, services, and availability

## Scope completed

Phase 3 implements the provider-management vertical slice from the ClinicOps specification.

### Backend

- Added `apps/api/src/services/doctors.service.ts` for scoped doctor, service, and availability business logic.
- Replaced broad doctor route handlers with route handlers that use clinic-scoped authorization and service-layer validation.
- Added clinic service CRUD endpoints:
  - `GET /api/v1/clinics/:clinicId/services`
  - `POST /api/v1/clinics/:clinicId/services`
  - `PATCH /api/v1/clinics/:clinicId/services/:serviceId`
  - `DELETE /api/v1/clinics/:clinicId/services/:serviceId`
- Added stronger doctor profile rules:
  - clinic-scoped list and creation
  - duplicate doctor-profile protection
  - soft deactivation
  - self/clinic-admin guarded updates
- Added availability rules:
  - HH:MM validation
  - end time must be after start time
  - overlapping active blocks are rejected
  - doctors can manage their own availability
- Improved slot generation so it supports multiple availability blocks and selected service duration.
- Added Phase 3 validation tests in `apps/api/src/__tests__/doctor-phase3.test.ts`.

### Frontend

- Replaced `/admin/doctors` placeholder with a connected Clinic Admin workspace.
- Added doctor creation form with loading/error/success states.
- Added services/pricing management with create/edit/deactivate actions.
- Added searchable doctor directory with profile status and fees.
- Added weekly availability editor with create/edit/delete actions.
- Added slot preview using the real `GET /doctors/:doctorId/slots` API.
- Replaced `/doctor/schedule` placeholder with a connected doctor self-schedule screen.

### Shared package

- Added `serviceSchema`, `doctorUpdateSchema`, `availabilitySchema`, `availabilityUpdateSchema`, and `slotsQuerySchema`.

### Documentation and Postman

- Updated README current status.
- Updated API reference.
- Updated manual QA checklist.
- Updated Postman collection with Phase 3 service and slot requests.

## Acceptance coverage

- Clinic Admin can create doctors.
- Doctor can view and manage own availability.
- Doctor availability can be configured.
- Available slots are generated from configured availability.
- Service duration can influence generated slot length.
- Disabled doctors and services are excluded from default active lists.

## Verification notes

Dependency installation timed out in the build environment, so full `npm install`, `type-check`, and build verification were not completed here. Run these locally:

```bash
npm install
npm run db:generate
npm run type-check
npm test
npm run build
```

## Next phase

Phase 4 should implement the complete appointment booking flow:

- public `/book/[clinicSlug]` connected booking screen
- patient appointment booking page
- appointment create/list/status/reschedule workflows
- conflict prevention using the Phase 3 slot logic
- receptionist confirmation/cancellation UI
- doctor confirmed appointment visibility
