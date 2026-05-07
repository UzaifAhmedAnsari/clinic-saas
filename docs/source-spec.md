# ClinicOps — Full-Stack Clinic Operations & Appointment Management SaaS

## 0. Purpose of this file

This document is a complete build specification for **ClinicOps**, a real-world, portfolio-grade full-stack project. It is written so it can be given directly to Chatgpt or any AI coding assistant to build the project phase by phase.

The project should prove practical ability in:

- Next.js, React.js, TypeScript, Tailwind CSS, responsive UI development
- Node.js, Express.js, REST APIs, JWT authentication, API integration
- PostgreSQL, Prisma ORM, relational schema design, SQL thinking
- Manual QA, regression testing, Postman, debugging, documentation
- Git, GitHub, GitHub Actions, Docker, Vercel, DigitalOcean-style deployment
- AI-assisted workflows through safe summarization and business insights

The project must be built as a polished SaaS-style web application, not as a basic CRUD demo.

---

# 1. Project summary

## 1.1 Project name

**ClinicOps — Full-Stack Clinic Operations & Appointment Management SaaS**

## 1.2 One-line description

A multi-clinic SaaS platform for managing doctors, patients, appointments, live queues, consultation records, billing, invoices, analytics, and AI-assisted admin summaries.

## 1.3 Real-world problem

Small and mid-sized clinics often manage appointments, walk-in patients, queue tokens, invoices, and patient records manually or through disconnected tools. ClinicOps centralizes the workflow into one role-based platform.

## 1.4 Target users

- Platform owner / Super Admin
- Clinic owner / Clinic Admin
- Receptionist
- Doctor
- Patient

## 1.5 Final product should feel like

A modern SaaS dashboard similar in quality to tools such as Linear, Notion, Vercel dashboards, Cal.com, or modern health-tech admin panels. The UI should feel premium, fast, clean, and production-ready.

---

# 2. Core product scope

ClinicOps is not a medical diagnosis app. It is an operations and record-management platform.

## 2.1 Included

- Multi-role authentication
- Clinic onboarding
- Doctor management
- Patient management
- Doctor availability and appointment booking
- Walk-in patient queue/token management
- Consultation notes and visit history
- File upload for non-sensitive demo reports/documents
- Billing and invoice generation
- Admin analytics
- AI-assisted summaries and operational insights
- Postman API collection
- Docker local setup
- CI/CD workflow
- Deployment-ready frontend/backend

## 2.2 Not included

- Real payment gateway integration
- Real SMS/WhatsApp sending in MVP
- Real medical diagnosis
- Real patient-sensitive production compliance
- Prescription of controlled substances
- Emergency medical triage

## 2.3 Important safety/product rule

AI must only summarize existing doctor/admin notes or operational data. It must not diagnose, prescribe, or replace professional medical advice.

Every AI-generated patient-facing explanation must include:

> This is an administrative summary only and not medical advice. Please consult your doctor for medical guidance.

---

# 3. Recommended tech stack

## 3.1 Monorepo

Use a monorepo structure.

Recommended structure:

```txt
clinicops/
  apps/
    web/                 # Next.js frontend
    api/                 # Express.js backend
  packages/
    shared/              # shared TypeScript types, constants, validators
    ui/                  # optional reusable UI components
    config/              # shared eslint/tsconfig/prettier config
  prisma/
    schema.prisma
    seed.ts
  docs/
    architecture.md
    api-reference.md
    qa-checklist.md
    deployment.md
  postman/
    clinicops.postman_collection.json
  .github/
    workflows/
      ci.yml
  docker-compose.yml
  README.md
  .env.example
```

## 3.2 Frontend

- Next.js with App Router
- React.js
- TypeScript strict mode
- Tailwind CSS
- shadcn/ui style component system
- React Hook Form
- Zod validation
- TanStack Query for API state
- Zustand or React Context for lightweight app state
- Recharts for analytics charts
- Framer Motion for subtle animations
- Lucide icons

## 3.3 Backend

- Node.js
- Express.js
- TypeScript
- Prisma ORM
- PostgreSQL
- JWT access token authentication
- Refresh token support optional but recommended
- Bcrypt for password hashing
- Zod or Joi for request validation
- Multer or cloud-ready upload abstraction for files
- Socket.io for live queue updates
- Winston/Pino for logging

## 3.4 Database

- PostgreSQL as primary database
- Prisma ORM for schema and migrations

## 3.5 AI provider

Use an abstraction layer.

```txt
apps/api/src/services/ai/
  ai.provider.ts
  openai.provider.ts
  gemini.provider.ts
  mock.provider.ts
```

The app must work even when no real AI key is present by falling back to `mock.provider.ts`.

## 3.6 DevOps

- Dockerfile for API
- Docker Compose for local API + PostgreSQL
- GitHub Actions for lint, type-check, test, and build
- Frontend deployable to Vercel
- Backend deployable to DigitalOcean App Platform, Render, Railway, or VPS
- PostgreSQL deployable to Supabase, Neon, or managed DigitalOcean database

---

# 4. Visual design and UX requirements

## 4.1 Design direction

The UI must be premium, clean, and business-grade.

Style keywords:

- Modern SaaS
- Minimal but not empty
- Soft shadows
- Rounded 2xl cards
- Clear hierarchy
- Smooth hover states
- Excellent spacing
- Beautiful dashboards
- Responsive mobile/tablet layouts
- Professional color palette
- High readability

## 4.2 Layout system

Every dashboard should use:

- Left sidebar navigation on desktop
- Bottom or collapsible navigation on mobile
- Top header with search, notifications, profile menu
- Breadcrumbs where needed
- Cards for grouped information
- Tables with filters, sorting, pagination
- Empty states
- Loading skeletons
- Error states
- Toast notifications

## 4.3 Required UI pages

### Public pages

```txt
/
/pricing
/features
/login
/register
/book/[clinicSlug]
```

### Super Admin

```txt
/super-admin/dashboard
/super-admin/clinics
/super-admin/clinics/[clinicId]
/super-admin/subscriptions
/super-admin/audit-logs
```

### Clinic Admin

```txt
/admin/dashboard
/admin/doctors
/admin/doctors/new
/admin/doctors/[doctorId]
/admin/receptionists
/admin/patients
/admin/appointments
/admin/billing
/admin/invoices
/admin/reports
/admin/settings
```

### Receptionist

```txt
/reception/dashboard
/reception/appointments
/reception/walk-ins
/reception/queue
/reception/billing
/reception/patients
```

### Doctor

```txt
/doctor/dashboard
/doctor/schedule
/doctor/appointments
/doctor/patients/[patientId]
/doctor/consultations/[appointmentId]
```

### Patient

```txt
/patient/dashboard
/patient/book-appointment
/patient/appointments
/patient/visits
/patient/invoices
/patient/profile
```

## 4.4 UX quality checklist

Every feature must include:

- Loading state
- Empty state
- Success toast
- Error toast
- Validation messages
- Disabled button state while submitting
- Pagination for long lists
- Search/filter where useful
- Responsive view
- Clear confirmation modal for destructive actions

---

# 5. User roles and permissions

## 5.1 Role list

```ts
type Role =
  | "SUPER_ADMIN"
  | "CLINIC_ADMIN"
  | "DOCTOR"
  | "RECEPTIONIST"
  | "PATIENT";
```

## 5.2 Permission matrix

| Feature | Super Admin | Clinic Admin | Doctor | Receptionist | Patient |
|---|---:|---:|---:|---:|---:|
| Manage clinics | Yes | No | No | No | No |
| Manage clinic settings | No | Yes | No | No | No |
| Manage doctors | No | Yes | No | No | No |
| Manage receptionists | No | Yes | No | No | No |
| View all clinic patients | No | Yes | Limited | Yes | Own only |
| Book appointments | No | Yes | No | Yes | Yes |
| Confirm/cancel appointments | No | Yes | No | Yes | Own cancel only |
| Manage queue | No | Yes | View | Yes | View own status |
| Add consultation notes | No | No | Yes | No | No |
| View consultation notes | No | Yes | Assigned doctor | Limited | Own summarized view |
| Create invoices | No | Yes | No | Yes | No |
| View analytics | Yes | Yes | Limited | Limited | No |
| AI summaries | Yes | Yes | Yes | Limited | Limited safe summaries |

## 5.3 Authorization rules

- Every protected API route must check authentication.
- Every protected API route must check role permissions.
- Clinic data must be scoped by `clinicId`.
- A clinic admin must never access another clinic's data.
- A doctor must only access assigned appointments or clinic-scoped data.
- A patient must only access their own records.

---

# 6. Database design

## 6.1 Main entities

- User
- Clinic
- ClinicMember
- DoctorProfile
- PatientProfile
- Service
- DoctorAvailability
- Appointment
- QueueToken
- VisitNote
- MedicalFile
- Invoice
- InvoiceItem
- Payment
- AuditLog
- AiLog
- Notification

## 6.2 Prisma model sketch

This is a high-level sketch. Chatgpt should implement a clean valid Prisma schema from this.

```prisma
enum Role {
  SUPER_ADMIN
  CLINIC_ADMIN
  DOCTOR
  RECEPTIONIST
  PATIENT
}

enum AppointmentStatus {
  PENDING
  CONFIRMED
  CHECKED_IN
  IN_CONSULTATION
  COMPLETED
  CANCELLED
  NO_SHOW
}

enum QueueStatus {
  WAITING
  CALLED
  IN_CONSULTATION
  COMPLETED
  SKIPPED
  CANCELLED
}

enum InvoiceStatus {
  DRAFT
  ISSUED
  PAID
  PARTIALLY_PAID
  CANCELLED
  REFUNDED
}

model User {
  id             String   @id @default(cuid())
  name           String
  email          String   @unique
  passwordHash   String
  phone          String?
  role           Role
  isActive       Boolean  @default(true)
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt

  clinicMembers  ClinicMember[]
  doctorProfile  DoctorProfile?
  patientProfile PatientProfile?
}

model Clinic {
  id          String   @id @default(cuid())
  name        String
  slug        String   @unique
  address     String?
  phone       String?
  email       String?
  logoUrl     String?
  timezone    String   @default("Asia/Karachi")
  isActive    Boolean  @default(true)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  members      ClinicMember[]
  services     Service[]
  appointments Appointment[]
  queueTokens  QueueToken[]
  invoices     Invoice[]
}

model ClinicMember {
  id        String   @id @default(cuid())
  clinicId  String
  userId    String
  role      Role
  createdAt DateTime @default(now())

  clinic Clinic @relation(fields: [clinicId], references: [id])
  user   User   @relation(fields: [userId], references: [id])

  @@unique([clinicId, userId])
}

model DoctorProfile {
  id             String   @id @default(cuid())
  userId         String   @unique
  clinicId       String
  specialization String
  bio            String?
  consultationFee Decimal
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt

  user          User @relation(fields: [userId], references: [id])
  availabilities DoctorAvailability[]
  appointments  Appointment[]
}

model PatientProfile {
  id          String   @id @default(cuid())
  userId      String   @unique
  clinicId    String?
  dateOfBirth DateTime?
  gender      String?
  address     String?
  emergencyContact String?
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  user         User @relation(fields: [userId], references: [id])
  appointments Appointment[]
  visitNotes   VisitNote[]
  invoices     Invoice[]
}

model Service {
  id        String   @id @default(cuid())
  clinicId  String
  name      String
  price     Decimal
  durationMins Int
  isActive  Boolean @default(true)

  clinic Clinic @relation(fields: [clinicId], references: [id])
}

model DoctorAvailability {
  id        String @id @default(cuid())
  doctorId  String
  dayOfWeek Int
  startTime String
  endTime   String
  slotMins  Int @default(30)
  isActive  Boolean @default(true)

  doctor DoctorProfile @relation(fields: [doctorId], references: [id])
}

model Appointment {
  id          String @id @default(cuid())
  clinicId    String
  doctorId    String
  patientId   String
  serviceId   String?
  status      AppointmentStatus @default(PENDING)
  startTime   DateTime
  endTime     DateTime
  reason      String?
  cancellationReason String?
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  clinic  Clinic @relation(fields: [clinicId], references: [id])
  doctor  DoctorProfile @relation(fields: [doctorId], references: [id])
  patient PatientProfile @relation(fields: [patientId], references: [id])
  queueToken QueueToken?
  visitNote  VisitNote?
  invoice    Invoice?

  @@index([clinicId, startTime])
  @@index([doctorId, startTime])
}

model QueueToken {
  id            String @id @default(cuid())
  clinicId      String
  appointmentId String? @unique
  tokenNumber   String
  status        QueueStatus @default(WAITING)
  createdAt     DateTime @default(now())
  calledAt      DateTime?
  completedAt   DateTime?

  clinic      Clinic @relation(fields: [clinicId], references: [id])
  appointment Appointment? @relation(fields: [appointmentId], references: [id])
}

model VisitNote {
  id            String @id @default(cuid())
  appointmentId String @unique
  patientId     String
  doctorId      String
  rawNotes      String
  aiSummary     String?
  followUpDate  DateTime?
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  appointment Appointment @relation(fields: [appointmentId], references: [id])
  patient     PatientProfile @relation(fields: [patientId], references: [id])
}

model MedicalFile {
  id          String @id @default(cuid())
  patientId   String
  clinicId    String
  uploadedById String
  fileName    String
  fileUrl     String
  mimeType    String
  sizeBytes   Int
  createdAt   DateTime @default(now())
}

model Invoice {
  id            String @id @default(cuid())
  clinicId      String
  patientId     String
  appointmentId String? @unique
  invoiceNumber String @unique
  status        InvoiceStatus @default(DRAFT)
  subtotal      Decimal
  discount      Decimal @default(0)
  tax           Decimal @default(0)
  total         Decimal
  paidAmount    Decimal @default(0)
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  clinic      Clinic @relation(fields: [clinicId], references: [id])
  patient     PatientProfile @relation(fields: [patientId], references: [id])
  appointment Appointment? @relation(fields: [appointmentId], references: [id])
  items       InvoiceItem[]
  payments    Payment[]
}

model InvoiceItem {
  id          String @id @default(cuid())
  invoiceId   String
  description String
  quantity    Int @default(1)
  unitPrice   Decimal
  total       Decimal

  invoice Invoice @relation(fields: [invoiceId], references: [id])
}

model Payment {
  id        String @id @default(cuid())
  invoiceId String
  amount    Decimal
  method    String
  reference String?
  createdAt DateTime @default(now())

  invoice Invoice @relation(fields: [invoiceId], references: [id])
}

model AuditLog {
  id        String @id @default(cuid())
  clinicId  String?
  userId    String?
  action    String
  entity    String
  entityId  String?
  metadata  Json?
  createdAt DateTime @default(now())
}

model AiLog {
  id        String @id @default(cuid())
  clinicId  String?
  userId    String?
  feature   String
  input     String
  output    String
  provider  String
  createdAt DateTime @default(now())
}
```

---

# 7. Backend API design

## 7.1 API base

```txt
/api/v1
```

## 7.2 Auth endpoints

```txt
POST   /api/v1/auth/register
POST   /api/v1/auth/login
POST   /api/v1/auth/logout
GET    /api/v1/auth/me
POST   /api/v1/auth/refresh
POST   /api/v1/auth/forgot-password      # optional
POST   /api/v1/auth/reset-password       # optional
```

## 7.3 Clinic endpoints

```txt
GET    /api/v1/clinics
POST   /api/v1/clinics
GET    /api/v1/clinics/:clinicId
PATCH  /api/v1/clinics/:clinicId
DELETE /api/v1/clinics/:clinicId
GET    /api/v1/clinics/:clinicId/stats
```

## 7.4 Member endpoints

```txt
GET    /api/v1/clinics/:clinicId/members
POST   /api/v1/clinics/:clinicId/members
PATCH  /api/v1/clinics/:clinicId/members/:memberId
DELETE /api/v1/clinics/:clinicId/members/:memberId
```

## 7.5 Doctor endpoints

```txt
GET    /api/v1/clinics/:clinicId/doctors
POST   /api/v1/clinics/:clinicId/doctors
GET    /api/v1/doctors/:doctorId
PATCH  /api/v1/doctors/:doctorId
DELETE /api/v1/doctors/:doctorId
GET    /api/v1/doctors/:doctorId/availability
POST   /api/v1/doctors/:doctorId/availability
PATCH  /api/v1/doctors/:doctorId/availability/:availabilityId
DELETE /api/v1/doctors/:doctorId/availability/:availabilityId
GET    /api/v1/doctors/:doctorId/slots?date=YYYY-MM-DD
```

## 7.6 Patient endpoints

```txt
GET    /api/v1/clinics/:clinicId/patients
POST   /api/v1/clinics/:clinicId/patients
GET    /api/v1/patients/:patientId
PATCH  /api/v1/patients/:patientId
GET    /api/v1/patients/:patientId/visits
GET    /api/v1/patients/:patientId/invoices
```

## 7.7 Appointment endpoints

```txt
GET    /api/v1/clinics/:clinicId/appointments
POST   /api/v1/clinics/:clinicId/appointments
GET    /api/v1/appointments/:appointmentId
PATCH  /api/v1/appointments/:appointmentId/status
PATCH  /api/v1/appointments/:appointmentId/reschedule
DELETE /api/v1/appointments/:appointmentId
```

Important appointment rules:

- Appointment start time must be inside doctor availability.
- Appointment must not overlap existing confirmed/check-in/in-consultation appointment.
- Patient can only cancel own future appointment.
- Receptionist/admin can confirm or cancel clinic appointments.
- Completed appointments cannot be deleted.

## 7.8 Queue endpoints

```txt
GET    /api/v1/clinics/:clinicId/queue
POST   /api/v1/clinics/:clinicId/queue
PATCH  /api/v1/queue/:queueTokenId/status
POST   /api/v1/queue/:queueTokenId/call
POST   /api/v1/queue/:queueTokenId/complete
```

Socket.io events:

```txt
queue:updated
queue:token-called
queue:token-completed
appointment:checked-in
```

## 7.9 Visit note endpoints

```txt
POST   /api/v1/appointments/:appointmentId/visit-note
GET    /api/v1/appointments/:appointmentId/visit-note
PATCH  /api/v1/visit-notes/:visitNoteId
POST   /api/v1/visit-notes/:visitNoteId/ai-summary
```

## 7.10 File endpoints

```txt
POST   /api/v1/patients/:patientId/files
GET    /api/v1/patients/:patientId/files
DELETE /api/v1/files/:fileId
```

## 7.11 Billing endpoints

```txt
GET    /api/v1/clinics/:clinicId/invoices
POST   /api/v1/clinics/:clinicId/invoices
GET    /api/v1/invoices/:invoiceId
PATCH  /api/v1/invoices/:invoiceId
POST   /api/v1/invoices/:invoiceId/payments
GET    /api/v1/invoices/:invoiceId/pdf
```

Invoice calculation rules:

```txt
subtotal = sum(item.quantity * item.unitPrice)
total = subtotal - discount + tax
paidAmount = sum(payments.amount)
status = PAID if paidAmount >= total
status = PARTIALLY_PAID if paidAmount > 0 and paidAmount < total
```

## 7.12 Analytics endpoints

```txt
GET /api/v1/clinics/:clinicId/analytics/overview
GET /api/v1/clinics/:clinicId/analytics/appointments
GET /api/v1/clinics/:clinicId/analytics/revenue
GET /api/v1/clinics/:clinicId/analytics/doctors
POST /api/v1/clinics/:clinicId/analytics/ai-summary
```

## 7.13 AI endpoints

```txt
POST /api/v1/ai/consultation-summary
POST /api/v1/ai/admin-insights
POST /api/v1/ai/patient-safe-summary
```

---

# 8. Frontend architecture

## 8.1 Suggested frontend folder structure

```txt
apps/web/
  app/
    (public)/
      page.tsx
      pricing/page.tsx
      features/page.tsx
    (auth)/
      login/page.tsx
      register/page.tsx
    (super-admin)/
    (clinic-admin)/
    (doctor)/
    (reception)/
    (patient)/
  components/
    common/
    layout/
    dashboard/
    forms/
    tables/
    charts/
    modals/
  features/
    auth/
    clinics/
    doctors/
    patients/
    appointments/
    queue/
    billing/
    analytics/
    ai/
  lib/
    api-client.ts
    auth.ts
    routes.ts
    utils.ts
  hooks/
  types/
  styles/
```

## 8.2 Required reusable components

```txt
AppShell
Sidebar
Topbar
StatCard
DataTable
SearchInput
FilterDropdown
DateRangePicker
ConfirmDialog
FormField
StatusBadge
RoleBadge
EmptyState
LoadingSkeleton
ErrorState
Pagination
ChartCard
```

## 8.3 Dashboard cards

### Clinic Admin dashboard

- Today appointments
- Waiting queue count
- Completed consultations
- Revenue today
- Upcoming appointments table
- Doctor availability overview
- Appointment status chart
- AI weekly summary card

### Doctor dashboard

- Today's appointments
- Next patient
- Pending consultation notes
- Completed consultations
- Schedule timeline

### Reception dashboard

- Check-in queue
- Walk-in creation form
- Appointment confirmations
- Invoice quick actions

### Patient dashboard

- Next appointment
- Visit history
- Pending invoices
- Book appointment CTA

---

# 9. Vertical slice development approach

Use vertical slices. Do not build the entire backend first and then UI. Each phase should include database, API, frontend, validation, tests, and documentation for that feature.

## 9.1 Definition of Done for every phase

A phase is complete only when:

- Database models/migrations are done
- API endpoints are implemented
- Frontend screens are connected to real APIs
- Auth/authorization is respected
- Loading/error/empty states exist
- Validation exists on frontend and backend
- At least basic tests/checks exist
- Postman collection is updated
- README/docs are updated
- No TypeScript errors
- No obvious console errors

---

# 10. Phase-by-phase build plan

## Phase 0 — Foundation and project setup

### Goal

Create the monorepo, tooling, styling foundation, Docker setup, and basic documentation.

### Build

- Initialize monorepo
- Create `apps/web` Next.js app
- Create `apps/api` Express app
- Configure TypeScript strict mode
- Configure ESLint and Prettier
- Configure Tailwind CSS
- Add shadcn-style base components
- Add Docker Compose with PostgreSQL
- Add Prisma setup
- Add `.env.example`
- Add basic README
- Add GitHub Actions skeleton

### Acceptance criteria

- `npm install` works
- `npm run dev` starts frontend and backend
- PostgreSQL runs locally through Docker Compose
- Prisma can connect to database
- README explains local setup

---

## Phase 1 — Authentication and role-based app shell

### Goal

Build secure login/register and separate dashboard shells for each role.

### Build

Backend:

- User model
- Register endpoint
- Login endpoint
- Password hashing
- JWT generation
- Auth middleware
- Role middleware
- `/auth/me`

Frontend:

- Login page
- Register page
- Auth store/session handling
- Protected routes
- Role-based redirect after login
- Dashboard layouts for all roles

### Acceptance criteria

- User can register/login
- Invalid login shows clean error
- Authenticated user can access their dashboard
- Wrong role cannot access restricted dashboard
- Token is stored safely and attached to API calls

### Tests

- Register validation
- Login success/failure
- Protected route without token
- Role guard rejection

---

## Phase 2 — Multi-clinic SaaS foundation

### Goal

Implement clinics, clinic membership, and clinic-scoped data access.

### Build

Backend:

- Clinic model
- ClinicMember model
- Create clinic endpoint
- List clinics endpoint
- Add member endpoint
- Clinic scope middleware
- Audit log utility

Frontend:

- Super admin clinic list
- Create clinic form
- Clinic detail page
- Clinic admin settings page
- Member management screen

### Acceptance criteria

- Super admin can create clinics
- Clinic admin can only view own clinic
- Members can be added with roles
- Clinic data cannot leak between clinics

---

## Phase 3 — Doctors, services, and availability

### Goal

Allow clinics to manage doctors, services, fees, and availability.

### Build

Backend:

- DoctorProfile model
- Service model
- DoctorAvailability model
- Doctor CRUD
- Service CRUD
- Availability CRUD
- Available slot generation endpoint

Frontend:

- Doctors list
- Doctor profile page
- Add/edit doctor form
- Services/pricing management
- Availability calendar or weekly schedule editor

### Acceptance criteria

- Clinic admin can create doctors
- Doctor can view own profile
- Doctor availability can be configured
- Available slots are generated correctly

### Important logic

- A slot should be generated only inside configured availability.
- Slot duration should come from service or availability default.
- Disabled doctors should not appear in public booking.

---

## Phase 4 — Appointment booking vertical slice

### Goal

Build complete appointment flow from patient booking to clinic confirmation.

### Build

Backend:

- Appointment model
- Create appointment endpoint
- Appointment list endpoint
- Status update endpoint
- Reschedule endpoint
- Conflict prevention logic

Frontend:

- Public booking page `/book/[clinicSlug]`
- Patient appointment booking page
- Appointment list for clinic admin/receptionist
- Appointment status badges
- Appointment detail modal
- Reschedule form

### Acceptance criteria

- Patient can book appointment
- Receptionist can confirm appointment
- Doctor sees confirmed appointments
- Double booking same doctor/time is blocked
- Cancelled appointments free the slot

### Tests

- Create valid appointment
- Reject overlapping appointment
- Reject appointment outside availability
- Status transition checks

---

## Phase 5 — Reception desk and live queue

### Goal

Build a real-time queue/token workflow for walk-ins and checked-in appointments.

### Build

Backend:

- QueueToken model
- Create queue token endpoint
- Check-in appointment creates/links queue token
- Queue status updates
- Socket.io events

Frontend:

- Reception queue board
- Create walk-in form
- Call next patient button
- Token status board
- Patient waiting screen
- Doctor next-patient card

### Acceptance criteria

- Receptionist can check in confirmed appointment
- Walk-in patient can be added
- Queue updates without page refresh
- Doctor can see next patient
- Token status changes are reflected everywhere

---

## Phase 6 — Consultation records and patient history

### Goal

Allow doctors to complete consultations and maintain visit history.

### Build

Backend:

- VisitNote model
- Create/update visit note endpoints
- Patient visit history endpoint
- File upload endpoint
- Appointment completion workflow

Frontend:

- Doctor consultation page
- Patient profile with timeline
- Visit note form
- File upload UI
- Patient visit history page

### Acceptance criteria

- Doctor can open appointment consultation screen
- Doctor can save notes
- Completing consultation updates appointment and queue
- Patient history shows visits chronologically
- Files can be uploaded and listed

---

## Phase 7 — Billing and invoices

### Goal

Implement billing workflow and invoice generation.

### Build

Backend:

- Invoice model
- InvoiceItem model
- Payment model
- Invoice creation endpoint
- Payment recording endpoint
- Invoice PDF generation endpoint
- Invoice status calculation

Frontend:

- Billing dashboard
- Create invoice form
- Invoice detail page
- Payment modal
- Download invoice button
- Patient invoice page

### Acceptance criteria

- Invoice can be created from appointment
- Multiple invoice items are supported
- Discount/tax/total calculations are correct
- Payment updates invoice status
- Invoice PDF downloads correctly

---

## Phase 8 — AI-assisted workflow

### Goal

Add safe AI features that improve productivity without pretending to be medical diagnosis.

### Build

AI abstraction:

- `AiProvider` interface
- Mock provider
- Real provider adapter optional
- Prompt templates
- AI log model

Features:

- Consultation note summary
- Admin weekly operations summary
- Appointment trend summary
- Patient-safe visit summary

### AI prompts

#### Consultation summary prompt

```txt
You are an administrative medical note summarizer. Summarize the provided doctor's notes into a clear, concise administrative summary. Do not add diagnosis, treatment, or advice not present in the original note. Return JSON with: summary, followUpItems, adminNotes, safetyDisclaimer.
```

#### Admin insights prompt

```txt
You are a clinic operations analyst. Based only on the provided appointment, queue, and billing metrics, summarize operational insights. Mention trends, bottlenecks, and admin actions. Do not provide medical advice.
```

### Acceptance criteria

- AI summary can be generated for visit notes
- AI admin summary appears on dashboard
- App works with mock AI provider
- AI logs are stored
- Disclaimers are visible where needed

---

## Phase 9 — Analytics and reports

### Goal

Create strong dashboard analytics for interview demonstration.

### Build

Backend analytics:

- Appointment counts by status
- Revenue by date
- Doctor consultation volume
- Average waiting time
- Cancellation rate
- New vs returning patients

Frontend analytics:

- Stat cards
- Line chart for appointments
- Bar chart for doctor volume
- Revenue chart
- Date range filter
- AI summary card

### Acceptance criteria

- Dashboard looks professional
- Charts respond to date range
- Metrics are calculated from database
- Empty analytics state works

---

## Phase 10 — QA, documentation, deployment, polish

### Goal

Make the project presentation-ready.

### Build

- Full README
- Architecture diagram
- API reference
- Postman collection
- QA checklist
- Seed data
- Demo accounts
- GitHub Actions CI
- Docker production notes
- Deployment guide
- Screenshots in README
- Final UI polish

### Acceptance criteria

- Fresh developer can run project using README
- Live frontend link works
- Backend API works
- Seed demo data works
- No broken major flows
- GitHub repo looks professional

---

# 11. Demo accounts

Seed these demo accounts.

```txt
Super Admin
email: super@clinicops.dev
password: Password123!

Clinic Admin
email: admin@clinicops.dev
password: Password123!

Doctor
email: doctor@clinicops.dev
password: Password123!

Receptionist
email: reception@clinicops.dev
password: Password123!

Patient
email: patient@clinicops.dev
password: Password123!
```

---

# 12. Seed data

Create seed data for:

- 2 clinics
- 4 doctors
- 3 receptionists
- 20 patients
- 50 appointments
- 20 completed visits
- 15 invoices
- Queue tokens for today's appointments
- Some cancelled/no-show appointments

This makes dashboard analytics look real.

---

# 13. Error handling standards

## 13.1 API error response format

```json
{
  "success": false,
  "message": "Human readable message",
  "code": "APPOINTMENT_CONFLICT",
  "details": {}
}
```

## 13.2 Frontend error display

- Form validation errors appear under fields
- API errors appear as toast and inline where useful
- Unexpected errors show friendly message
- Console should not show avoidable errors

---

# 14. Testing strategy

## 14.1 Backend unit tests

Test:

- Auth service
- Password hashing
- JWT verification
- Appointment conflict logic
- Invoice calculation
- Role permission checks
- AI mock provider

## 14.2 API integration tests

Test:

- Register/login
- Create clinic
- Add doctor
- Create availability
- Book appointment
- Prevent double booking
- Check in patient
- Create invoice
- Record payment

## 14.3 Manual QA checklist

Create `docs/qa-checklist.md` with:

- Auth checklist
- Clinic admin checklist
- Doctor checklist
- Receptionist checklist
- Patient checklist
- Appointment checklist
- Queue checklist
- Billing checklist
- AI checklist
- Responsive UI checklist

---

# 15. Postman collection requirements

The Postman collection must include folders:

```txt
Auth
Clinics
Members
Doctors
Patients
Appointments
Queue
Visit Notes
Billing
Analytics
AI
```

Use environment variables:

```txt
base_url
access_token
clinic_id
doctor_id
patient_id
appointment_id
invoice_id
```

---

# 16. Deployment requirements

## 16.1 Frontend

- Deploy to Vercel
- Set API URL env variable
- Ensure all routes build successfully

## 16.2 Backend

- Deploy to DigitalOcean/Render/Railway/VPS
- Set environment variables
- Run Prisma migrations
- Health check endpoint:

```txt
GET /api/v1/health
```

## 16.3 Database

- Managed PostgreSQL recommended
- Use migrations, not manual schema edits
- Seed demo data after migration

---

# 17. GitHub Actions CI

Pipeline should run:

```txt
install dependencies
lint
type-check
unit tests
build frontend
build backend
```

Do not deploy automatically in MVP unless environment is configured.

---

# 18. README structure

The final README must include:

```txt
Project title
Live demo links
Demo credentials
Screenshots
Features
Tech stack
Architecture overview
Folder structure
Environment variables
Local setup
Database setup
Seed command
API documentation link
Postman collection
Testing instructions
Deployment guide
Known limitations
Future improvements
```

---

# 19. Future improvements

After MVP:

- Calendar sync
- Real SMS/WhatsApp reminders
- Email notifications
- Advanced report exports
- Subscription billing
- Multi-branch clinic support
- Audit trail UI
- Patient portal enhancements
- Advanced permissions
- Appointment reminders
- Dark mode

---

# 20. Final interview presentation script

Use this flow in interview:

1. Explain problem: clinics need one system for appointments, queue, billing, and records.
2. Show public clinic booking page.
3. Book appointment as patient.
4. Login as receptionist and confirm/check in patient.
5. Show live queue/token board.
6. Login as doctor and open consultation.
7. Add notes and generate AI administrative summary.
8. Complete appointment.
9. Create invoice and record payment.
10. Show clinic admin analytics dashboard.
11. Show GitHub repo structure.
12. Show Prisma schema and API routes.
13. Show Docker Compose, GitHub Actions, and deployment docs.

---

# 21. Chatgpt build instruction

When giving this file to Chatgpt, use this instruction:

```txt
Build this project phase by phase using the exact specification in this document. Use vertical slices. Do not skip validation, loading states, error states, responsive design, seed data, tests, README, or Postman documentation. After each phase, list completed files, commands to run, and remaining tasks. Keep the UI premium, modern, responsive, and production-quality. Use mock AI provider if no API key is provided. Do not implement medical diagnosis or unsafe medical advice.
```
