# ClinicOps Architecture

ClinicOps uses a monorepo with a Next.js frontend, Express API, shared validators/types, and Prisma-managed PostgreSQL schema.

## Request flow

1. Frontend sends authenticated requests to `/api/v1`.
2. Express validates payloads with Zod.
3. Auth middleware verifies JWT access tokens.
4. Role middleware checks coarse permissions.
5. Clinic scope middleware blocks cross-clinic data access.
6. Prisma performs relational database operations.
7. Audit and AI logs are persisted for sensitive workflows.

## Core boundaries

- `apps/web`: UI routes, reusable SaaS dashboard shell, common components.
- `apps/api`: REST endpoints, auth, validation, authorization, business logic.
- `packages/shared`: shared role constants, Zod schemas, API envelopes, safety disclaimer.
- `prisma`: source of truth for relational models and seed data.

## AI architecture

AI calls go through `AiProvider`. The default mock provider keeps the project runnable without external keys. Real providers can be added behind `openai.provider.ts` or `gemini.provider.ts` without changing route handlers.

## Authorization model

- Super Admin can manage all clinics.
- Clinic Admin and Receptionist are scoped to their clinic memberships.
- Doctors can access assigned or clinic-scoped operational data.
- Patients are restricted to their own records in production hardening.

## Phase 2 tenant foundation details

The clinic foundation uses two levels of authorization:

1. `requireAuth` verifies the JWT and loads the platform role plus known clinic IDs from the token.
2. `requireClinicAccess` re-checks the current `clinicId` against the database and attaches `req.clinicContext` with the member role for that clinic.
3. `requireClinicRole` authorizes actions such as clinic settings updates and member management using the clinic-scoped role, while still allowing `SUPER_ADMIN` platform override.

Member update and delete operations query by both `memberId` and `clinicId` so a valid member ID from one clinic cannot be modified through another clinic route.

## Phase 3 architecture addition

Doctor, service, and availability workflows use a vertical-slice service layer:

- `doctor.routes.ts` contains only Express routing, auth middleware, and response envelopes.
- `doctors.service.ts` owns doctor creation, service CRUD, availability validation, duplicate checks, overlap checks, and audit logging.
- `appointments.service.ts` owns shared scheduling logic so appointment booking and slot preview use the same availability/conflict rules.
- `packages/shared` exports validation schemas used by API tests and route handlers.
- `apps/web/features/doctors` owns the connected Clinic Admin and Doctor schedule UI.

The intended flow is:

1. Clinic Admin creates services and doctors in `/admin/doctors`.
2. Clinic Admin or Doctor creates weekly availability blocks.
3. Slot preview calls `GET /doctors/:doctorId/slots` and receives generated bookable windows.
4. Phase 4 appointment booking will reuse the same slot and conflict logic.

## Phase 4 appointment architecture notes

Appointment logic lives in `apps/api/src/services/appointments.service.ts`. Routes remain thin and delegate all business rules to the service layer. The service owns:

- public booking option lookup;
- public patient upsert for demo booking;
- authenticated patient self-booking;
- clinic membership and role scoping;
- entity consistency checks across clinic, doctor, patient, and service;
- availability and overlap checks;
- role-specific status transition rules;
- audit log writes for created, updated, rescheduled, and deleted appointments.

The frontend uses `apps/web/features/appointments` for reusable appointment booking and board clients. Public booking uses unauthenticated public API routes. Authenticated role dashboards use the same appointment board component with role-specific actions.


### Phase 5 queue architecture

Queue behavior is centralized in `apps/api/src/services/queue.service.ts`. The service performs clinic-scope authorization, token-number generation, appointment check-in, walk-in creation, status transitions, audit logging, and Socket.io event emission. The route layer only validates HTTP shape and delegates to the service.

Reception pages use connected client components under `apps/web/features/queue`. The queue board subscribes to Socket.io events and refreshes the API-backed board whenever queue events are emitted.


## Consultation service boundary

Phase 6 centralizes visit-note, patient-history, and medical-file authorization in `consultation.service.ts`. Routes no longer access visit notes or medical files directly. The service enforces:

- assigned doctor writes consultation notes
- clinic admin can view clinic patient history and generate summaries
- receptionist gets limited patient-safe summaries
- patient only sees own patient-safe visit history
- demo file uploads are limited by MIME type and size

## Phase 7 billing architecture

Billing logic lives in `apps/api/src/services/invoices.service.ts`. Routes are intentionally thin and delegate tenant scoping, patient/appointment validation, invoice total calculation, payment recording, status recalculation, audit logging, and PDF rendering to the service layer. The frontend uses `apps/web/features/billing` for staff invoice management and patient invoice history.

## Phase 8 AI workflow architecture

The AI layer is intentionally separated from routes and clinical data access:

```txt
routes/ai.routes.ts
  -> services/ai-workflow.service.ts
    -> scoped Prisma reads
    -> services/ai/prompt-templates.ts
    -> services/ai/index.ts
      -> mock/openai/gemini provider adapter
      -> AiLog write
```

Provider output is parsed and normalized before it reaches the frontend. Patient-facing summaries always receive the required administrative-only disclaimer. The mock provider is the default and keeps the project demo-ready without external API keys.

## Phase 9 analytics architecture

Analytics now uses a dedicated service layer:

```txt
routes/analytics.routes.ts
  -> services/analytics.service.ts
    -> role-aware clinic scope
    -> Prisma aggregate/group/read queries
    -> normalized chart-ready DTOs
    -> optional AI analytics summary handoff
```

The route layer only applies authentication, clinic access, and role middleware. The service layer owns date-range parsing, doctor scoping, financial permission checks, patient cohort calculations, wait-time calculations, and chart-ready response shaping.

Revenue analytics are explicitly admin-only. Doctor users are automatically scoped to their own `DoctorProfile`, and patient members are blocked from clinic analytics.

## Phase 10 final polish architecture notes

Phase 10 adds two lightweight operational slices around the existing architecture:

- Staff management routes create or reuse receptionist users and assign clinic-scoped membership. This keeps reception authorization aligned with the existing `ClinicMember` model rather than adding a separate staff profile table.
- Audit log routes expose already-recorded `AuditLog` rows to Super Admins and clinic admins. The log writer remains centralized in `audit.service.ts`, while route-level access is enforced by `requireAuth`, `requireRole`, `requireClinicAccess`, and `requireClinicRole`.

The project also includes dependency-light verification scripts under `scripts/` so a reviewer can validate repository completeness and TypeScript/TSX syntax before a full dependency install is available.
