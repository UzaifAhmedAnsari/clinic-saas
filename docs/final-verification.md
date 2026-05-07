# Final Verification Guide

Use this guide before presenting or deploying ClinicOps.

## 1. Environment

```bash
cp .env.example .env
```

Required values:

```txt
DATABASE_URL=postgresql://clinicops:clinicops@localhost:5432/clinicops?schema=public
JWT_ACCESS_SECRET=replace-with-a-long-random-secret
JWT_REFRESH_SECRET=replace-with-another-long-random-secret
CORS_ORIGIN=http://localhost:3000
NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1
NEXT_PUBLIC_SOCKET_URL=http://localhost:4000
AI_PROVIDER=mock
```

## 2. Install and database

```bash
npm install
docker compose up -d postgres
npm run db:generate
npm run db:migrate
npm run db:seed
```

## 3. Automated checks

```bash
npm run verify:phase10
npm run lint
npm run type-check
npm test
npm run build
```

## 4. Runtime smoke test

Start the app:

```bash
npm run dev
```

Check:

- API health: `GET http://localhost:4000/api/v1/health`
- Web home: `http://localhost:3000`
- Public booking: `http://localhost:3000/book/northside-family`

## 5. Role smoke test

Use `Password123!` for each account.

| Role | Email | Smoke path |
|---|---|---|
| Super Admin | super@clinicops.dev | `/super-admin/clinics`, `/super-admin/audit-logs` |
| Clinic Admin | admin@clinicops.dev | `/admin/dashboard`, `/admin/doctors`, `/admin/reports` |
| Receptionist | reception@clinicops.dev | `/reception/appointments`, `/reception/queue`, `/reception/patients` |
| Doctor | doctor@clinicops.dev | `/doctor/dashboard`, `/doctor/schedule` |
| Patient | patient@clinicops.dev | `/patient/dashboard`, `/patient/profile`, `/patient/invoices` |

## 6. Core flow smoke test

1. Open public booking and create a pending appointment.
2. Login as receptionist and confirm the appointment.
3. Check in the appointment and verify a queue token appears.
4. Login as doctor and start/open consultation.
5. Save visit notes and generate an AI administrative summary.
6. Complete consultation.
7. Login as clinic admin or receptionist and create an invoice.
8. Record partial/full payment.
9. Open `/admin/reports` and verify analytics update.
10. Open Super Admin audit logs and verify activity was recorded.

## 7. Deployment readiness checklist

- Production database URL configured.
- Strong JWT secrets configured.
- `CORS_ORIGIN` matches the deployed frontend URL.
- `NEXT_PUBLIC_API_URL` points to `/api/v1` on the deployed backend.
- `AI_PROVIDER=mock` unless a real provider is intentionally configured.
- `npm run db:generate` and `npx prisma migrate deploy --schema prisma/schema.prisma` run before traffic.
- Demo seed only used in demo/staging environments, not real production patient environments.
