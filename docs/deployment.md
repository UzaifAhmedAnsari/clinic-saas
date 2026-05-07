# ClinicOps Deployment Guide

## Local development

```bash
cp .env.example .env
npm install
docker compose up -d postgres
npm run db:generate
npm run db:migrate
npm run db:seed
npm run dev
```

- Web: `http://localhost:3000`
- API: `http://localhost:4000/api/v1`
- Health: `http://localhost:4000/api/v1/health`

## Production-style Docker Compose

A production-style compose file is available for VPS-style demos:

```bash
cp .env.example .env
# set production-safe JWT secrets, frontend/backend URLs, and database password
docker compose -f docker-compose.prod.yml up --build -d
```

After containers are healthy, run migrations from a one-off shell or CI job:

```bash
npm run db:generate
npx prisma migrate deploy --schema prisma/schema.prisma
```

Use `npm run db:seed` only for demo/staging environments.

## Frontend deployment

Deploy `apps/web` to Vercel.

Required environment variables:

```txt
NEXT_PUBLIC_API_URL=https://your-api.example.com/api/v1
NEXT_PUBLIC_SOCKET_URL=https://your-api.example.com
```

Build command:

```bash
npm run build -w @clinicops/web
```

## Backend deployment

Deploy `apps/api` to Render, Railway, DigitalOcean App Platform, Fly.io, or a VPS.

Required environment variables:

```txt
NODE_ENV=production
DATABASE_URL=postgresql://...
API_PORT=4000
JWT_ACCESS_SECRET=strong-random-secret
JWT_REFRESH_SECRET=another-strong-random-secret
CORS_ORIGIN=https://your-frontend.example.com
AI_PROVIDER=mock
UPLOAD_DIR=uploads
```

Startup command after build:

```bash
npm run start -w @clinicops/api
```

Health check path:

```txt
/api/v1/health
```

## Database

Use managed PostgreSQL such as Supabase, Neon, Railway Postgres, or DigitalOcean Managed Database.

Rules:

- Use Prisma migrations; do not hand-edit production schema.
- Run `npx prisma migrate deploy --schema prisma/schema.prisma` before serving traffic.
- Seed only demo/staging data, not real patient production data.
- Enable automated database backups in the hosting provider.

## GitHub Actions CI

The workflow in `.github/workflows/ci.yml` runs:

```txt
npm ci
npm run db:generate
npm run lint
npm run type-check
npm test
npm run build
```

Add deployment jobs only after secrets and environments are configured.

## Production safety checklist

- Strong JWT secrets set.
- `CORS_ORIGIN` exactly matches deployed frontend.
- Upload directory is persistent or replaced with a cloud storage adapter.
- `AI_PROVIDER=mock` unless a real AI key is configured intentionally.
- Patient-facing AI summaries include the administrative-only disclaimer.
- Real patient data is not used without a compliance/security review.
- Demo password and seed data are not used in real production.

## Phase 12 production wiring notes

Phase 12 adds production extension points that are intentionally safe in local development:

- Set social provider credentials with `SOCIAL_GOOGLE_CLIENT_ID`, `SOCIAL_GOOGLE_CLIENT_SECRET`, etc.
- Replace mock checkout with Stripe using `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, and `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`.
- Connect email templates to a transactional email provider such as Resend, Postmark, SendGrid, SES, or Mailgun.
- Keep `AI_PROVIDER=mock` unless a real AI provider key is configured.
- Run `npm run db:migrate` after upgrading because Phase 12 adds password reset, social account, subscription, checkout, and support-message tables.
