# Phase 8 — AI-assisted workflow

Phase 8 adds safe AI workflows for ClinicOps. AI is scoped to administrative productivity and never diagnoses, prescribes, or replaces a clinician.

## Implemented backend scope

- `AiProvider` abstraction remains provider-agnostic.
- `mock.provider.ts` works without an API key.
- Provider output is normalized into structured JSON.
- Consultation and patient-facing summaries always include the required disclaimer.
- AI runs are stored in `AiLog` with clinic/user/feature/provider metadata.
- Clinic-scoped AI authorization is enforced before reading notes or metrics.

## Endpoints

```txt
POST /api/v1/ai/consultation-summary
POST /api/v1/ai/admin-insights
POST /api/v1/ai/patient-safe-summary
GET  /api/v1/clinics/:clinicId/ai/logs
POST /api/v1/clinics/:clinicId/analytics/ai-summary
POST /api/v1/visit-notes/:visitNoteId/ai-summary
```

## Safety rules

- AI uses only existing doctor notes or operational metrics.
- AI must not create diagnosis, treatment, medication, or medical advice.
- Patient-safe summaries include:

```txt
This is an administrative summary only and not medical advice. Please consult your doctor for medical guidance.
```

## Frontend scope

- Clinic admin dashboard includes a connected AI operations summary card.
- Admin reports page includes date-range AI insights and recent AI logs.
- Patient record timelines can generate patient-safe administrative summaries for authorized visit notes.
- Doctor consultation screen still supports administrative visit-note summaries.

## Manual QA

1. Login as clinic admin.
2. Open `/admin/reports`.
3. Generate admin insights for a date range.
4. Confirm `AiLog` appears in recent logs.
5. Login as doctor and save a visit note.
6. Generate consultation summary.
7. Login as patient and confirm only patient-safe summary/disclaimer is visible.
8. Attempt cross-clinic AI access and confirm API returns a 403.
