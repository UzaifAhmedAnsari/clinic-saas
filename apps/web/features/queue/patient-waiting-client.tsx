'use client';

import { useEffect, useMemo, useState } from 'react';
import { EmptyState } from '@/components/common/empty-state';
import { LoadingSkeleton } from '@/components/common/loading-skeleton';
import { StatusBadge } from '@/components/common/status-badge';
import { Card, CardHeader } from '@/components/ui/card';
import type { Clinic } from '@/features/clinics/types';
import { api } from '@/lib/api-client';
import type { QueueToken } from './types';

export function PatientWaitingClient() {
  const [tokens, setTokens] = useState<QueueToken[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const clinics = await api<Clinic[]>('/clinics');
        const results = await Promise.all(clinics.map((clinic) => api<QueueToken[]>(`/clinics/${clinic.id}/queue?limit=20`).catch(() => [])));
        setTokens(results.flat());
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load your queue status');
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, []);

  const active = useMemo(() => tokens.filter((token) => !['COMPLETED', 'CANCELLED'].includes(token.status)), [tokens]);
  if (loading) return <LoadingSkeleton />;

  return <Card><CardHeader title="Your waiting status" description="Clinic queue updates are scoped to your own patient profile." />{error ? <p className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p> : null}{active.length === 0 ? <EmptyState title="No active queue token" description="Checked-in appointments and walk-ins will appear here." /> : <div className="grid gap-3 md:grid-cols-2">{active.map((token) => <div key={token.id} className="rounded-2xl border border-slate-200 p-4"><div className="flex items-center justify-between"><p className="text-3xl font-bold text-ink">{token.tokenNumber}</p><StatusBadge status={token.status} /></div><p className="mt-3 text-sm font-medium text-slate-700">{token.appointment?.doctor.user.name}</p><p className="text-xs text-muted">{token.appointment?.service?.name ?? 'Clinic visit'}</p></div>)}</div>}</Card>;
}
