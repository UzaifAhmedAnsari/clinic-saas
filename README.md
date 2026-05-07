# ClinicOps — Full-Stack Clinic Operations & Appointment Management SaaS

ClinicOps is a full-stack multi-clinic SaaS platform for clinic operations: authentication, clinic onboarding, doctors, services, availability, appointment booking, reception queue, consultations, patient history, invoices, analytics, and safe AI-assisted administrative summaries.

The project is built phase-by-phase as a monorepo so each vertical slice includes database, API, UI, validation, tests/checks, docs, and Postman coverage.

## Live demo links

Deployment URLs are intentionally blank until hosting is configured.

- Frontend: _add Vercel URL_
- Backend health check: _add API URL_/api/v1/health

## Seeded local credentials

All seeded accounts use this password:

```txt
Password123!
```

| Role | Email |
|---|---|
| Super Admin | super@clinicops.dev |
| Clinic Admin | admin@clinicops.dev |
| Doctor | doctor@clinicops.dev |
| Receptionist | reception@clinicops.dev |
| Patient | patient@clinicops.dev |

## Screenshots to capture

After running locally or deploying, capture these screens and place them under `docs/screenshots/` or your GitHub README assets:

1. Public landing page
2. Public booking page `/book/northside-family`
3. Clinic admin dashboard
4. Reception queue board
5. Doctor consultation screen
6. Invoice management page
7. Analytics reports dashboard
8. Super admin audit logs

See `docs/screenshots.md` for the exact capture checklist.

## Tech stack

- Monorepo: npm workspaces
- Frontend: Next.js App Router, React, TypeScript, Tailwind CSS, Recharts, Socket.io client
- Backend: Node.js, Express, TypeScript, Prisma ORM, PostgreSQL, JWT auth, Zod validation, Socket.io, Multer uploads
- Shared package: shared roles, statuses, validators, and request schemas
- AI: provider abstraction with mock fallback; optional OpenAI/Gemini adapter points
- DevOps: Docker Compose, API Dockerfile, Web Dockerfile, GitHub Actions CI, deployment docs

## Folder structure

```txt
clinicops/
  apps/
    api/                 Express API
    web/                 Next.js frontend
  packages/
    shared/              Shared schemas/types
    ui/                  Optional UI package shell
    config/              Shared config shell
  prisma/                Prisma schema and seed
  docs/                  Architecture, API, QA, deployment, phase notes
  postman/               Postman collection
  scripts/               Dependency-light verification scripts
  .github/workflows/     CI
```

## Local setup

```bash
cp .env.example .env
npm install
docker compose up -d postgres
npm run db:generate
npm run db:migrate
npm run db:seed
npm run dev
```

Open:

- Web: http://localhost:3000
- API: http://localhost:4000/api/v1
- Health check: http://localhost:4000/api/v1/health

## Verification commands

```bash
npm run verify:phase11
npm run lint
npm run type-check
npm test
npm run build
```

`verify:phase11` is dependency-light and checks required structure plus TypeScript/TSX transpile syntax. Full verification still requires a successful `npm install`.

## Database and seed

```bash
npm run db:generate
npm run db:migrate
npm run db:seed
```

Seed data includes:

- 2 clinics
- seeded accounts for all five roles
- 4 doctors
- 3 receptionists
- 20 patients
- 50 appointments
- 20 completed visits
- 15 invoices
- today's queue tokens where applicable
- audit log seed marker

## API documentation

- Human-readable API docs: `docs/api-reference.md`
- Postman collection: `postman/clinicops.postman_collection.json`
- Environment variables: `base_url`, `access_token`, `clinic_id`, `doctor_id`, `patient_id`, `appointment_id`, `invoice_id`

## Deployment

See `docs/deployment.md` for local Docker, Vercel frontend, Render/Railway/DigitalOcean backend, managed PostgreSQL, production migrations, and CI notes.

Production-style Docker Compose is available in:

```bash
docker-compose.prod.yml
```

## Safety note

ClinicOps is an operations and record-management platform. AI features summarize existing operational or doctor/admin notes only. They do not diagnose, prescribe, triage emergencies, or replace medical guidance. Patient-facing summaries must include:

```txt
This is an administrative summary only and not medical advice. Please consult your doctor for medical guidance.
```

## Completed phase status

- Phase 0 — Foundation and project setup
- Phase 1 — Authentication and role-based app shell baseline
- Phase 2 — Multi-clinic SaaS foundation
- Phase 3 — Doctors, services, and availability
- Phase 4 — Appointment booking vertical slice
- Phase 5 — Reception desk and live queue
- Phase 6 — Consultation records and patient history
- Phase 7 — Billing and invoices
- Phase 8 — AI-assisted workflow
- Phase 9 — Analytics and reports
- Phase 10 — QA, documentation, deployment, polish, connected remaining management shells, audit logs, and verification scripts
- Phase 11 — Product-grade SaaS UX polish, stronger landing site, profile/logout UX, and removal of portfolio/demo language from the user-facing application

## Known limitations

- Real payment gateway integration is intentionally out of MVP scope.
- Real SMS/WhatsApp/email sending is a future integration.
- Subscription billing UI is roadmap-ready but does not process payments.
- Production healthcare compliance requires a real legal/security review before real patient data is used.
- The invoice PDF endpoint is a lightweight demo implementation and should be replaced with a full PDF rendering service for production.
- This package was statically checked in the build environment, but full dependency install/build/test must be run locally because `npm install` timed out in the artifact environment.

## Interview demo flow

1. Explain the clinic operations problem.
2. Show public booking.
3. Book an appointment as patient.
4. Confirm/check in as receptionist.
5. Show live queue.
6. Open doctor consultation.
7. Save notes and generate AI admin summary.
8. Complete appointment.
9. Create invoice and record payment.
10. Show analytics dashboard.
11. Show super admin clinic/audit pages.
12. Show Prisma schema, API routes, Docker, CI, and docs.

A full script is available in `docs/demo-script.md`.

## Phase 12 modern SaaS expansion

Phase 12 adds product-grade SaaS experience improvements beyond the original MVP checklist:

- Stronger visual landing page
- Expanded marketing pages: Solutions, Integrations, Enterprise, Help, Resources, Blog
- Floating product support chatbot
- Contact sales form
- Forgot/reset password flow
- Email template previews
- Social-login provider readiness UI
- Mock Stripe-style checkout sessions
- Subscription records and Super Admin checkout flow

Run after upgrading:

```bash
npm run db:generate
npm run db:migrate
npm run verify:phase12
npm run dev
```

New pages to check:

```txt
/solutions
/integrations
/enterprise
/help
/resources
/resources/email-templates
/blog
/forgot-password
/reset-password?token=local-reset-token
/checkout/mock?sessionId=...
```
