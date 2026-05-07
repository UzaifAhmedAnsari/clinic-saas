# Phase 9 — Analytics and Reports

Phase 9 turns the earlier analytics placeholders into a real clinic reporting slice. Metrics are calculated from database records and are scoped by clinic membership and role.

## Implemented backend scope

- Added `analytics.service.ts` as the source of truth for reporting calculations.
- Added shared analytics query validation with `analyticsRangeQuerySchema` and `analyticsAiSummarySchema`.
- Replaced basic route-level Prisma calls with service-backed endpoints.
- Added role-aware analytics access:
  - `SUPER_ADMIN` and `CLINIC_ADMIN` can see full clinic analytics.
  - `RECEPTIONIST` can view operational analytics.
  - `DOCTOR` is scoped to their own doctor profile and cannot view financial totals.
  - `PATIENT` is blocked from clinic analytics.
- Fixed the duplicate `subtotal` field in the Prisma `Invoice` model.

## Endpoints

```txt
GET  /api/v1/clinics/:clinicId/analytics/overview?dateFrom=YYYY-MM-DD&dateTo=YYYY-MM-DD
GET  /api/v1/clinics/:clinicId/analytics/appointments?dateFrom=YYYY-MM-DD&dateTo=YYYY-MM-DD
GET  /api/v1/clinics/:clinicId/analytics/revenue?dateFrom=YYYY-MM-DD&dateTo=YYYY-MM-DD
GET  /api/v1/clinics/:clinicId/analytics/doctors?dateFrom=YYYY-MM-DD&dateTo=YYYY-MM-DD
POST /api/v1/clinics/:clinicId/analytics/ai-summary
```

Supported query filters:

- `dateFrom` and `dateTo` in `YYYY-MM-DD` format.
- `doctorId` for clinic admin/receptionist scoped doctor reporting.
- `status` for appointment status filtering on appointment metrics.

## Metrics added

- Appointment counts by status.
- Daily appointment time series.
- Completed, active, cancelled, and no-show counts.
- Cancellation rate.
- No-show rate.
- New vs returning patient mix.
- Unique patient count.
- Average queue wait time from token creation to call time.
- Revenue totals: billed, collected, outstanding, collection rate, average invoice value.
- Revenue by date.
- Invoice status distribution.
- Top invoice line items.
- Doctor volume, completion rate, cancellation rate, unique patients, average consultation minutes, and collected revenue when allowed.

## Frontend scope

- Replaced `/admin/reports` with a connected analytics dashboard.
- Added date-range and clinic filters.
- Added stat cards for appointments, cancellation rate, average wait, and revenue collected.
- Added Recharts visuals for:
  - appointment trend,
  - status mix,
  - doctor volume,
  - new vs returning patients,
  - revenue trend.
- Added doctor performance table.
- Added admin-only AI analytics summary card.
- Updated clinic admin dashboard to use live analytics rather than static placeholder metrics.

## Manual QA

1. Login as `admin@clinicops.dev`.
2. Open `/admin/reports`.
3. Select the seeded clinic and a 30-day range.
4. Confirm stat cards and charts load from API data.
5. Change the date range and click **Apply range**.
6. Confirm appointment/revenue/doctor charts update.
7. Generate an analytics AI summary.
8. Login as `doctor@clinicops.dev` and call analytics APIs with the doctor token; confirm doctor scope is limited to own data and revenue is blocked.
9. Login as `patient@clinicops.dev` and confirm analytics routes return 403.
