'use client';

import { useEffect, useState } from 'react';
import { EmptyState } from '@/components/common/empty-state';
import { ErrorState } from '@/components/common/error-state';
import { LoadingSkeleton } from '@/components/common/loading-skeleton';
import { Card, CardHeader } from '@/components/ui/card';
import { PatientRecordClient } from './patient-record-client';
import { api } from '@/lib/api-client';

type MePatient = { id: string } | null;

export function PatientVisitHistoryClient() {
  const [patientId, setPatientId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError('');
      try {
        const profile = await api<MePatient>('/patients/me/profile');
        setPatientId(profile?.id ?? '');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load patient profile');
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, []);

  if (loading) return <LoadingSkeleton />;
  if (error) return <ErrorState message={error} />;
  if (!patientId) return <Card><CardHeader title="Visits" description="Patient-safe administrative summaries appear here after a consultation." /><EmptyState title="No patient profile" description="Book an appointment or ask the clinic to create your patient profile." /></Card>;
  return <PatientRecordClient patientId={patientId} readonly />;
}
