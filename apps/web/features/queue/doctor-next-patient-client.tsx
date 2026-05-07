'use client';

import { useEffect, useMemo, useState } from 'react';
import { EmptyState } from '@/components/common/empty-state';
import { StatusBadge } from '@/components/common/status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import type { Clinic } from '@/features/clinics/types';
import { api } from '@/lib/api-client';
import type { QueueToken } from './types';

export function DoctorNextPatientClient() {
  const [tokens, setTokens] = useState<QueueToken[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState('');
  const [error, setError] = useState('');

  async function load() {
    try {
      const clinics = await api<Clinic[]>('/clinics');
      const results = await Promise.all(clinics.map((clinic) => api<QueueToken[]>(`/clinics/${clinic.id}/queue?limit=50`).catch(() => [])));
      setTokens(results.flat());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load doctor queue');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);
  const next = useMemo(() => tokens.find((token) => token.status === 'CALLED') ?? tokens.find((token) => token.status === 'WAITING') ?? tokens.find((token) => token.status === 'IN_CONSULTATION'), [tokens]);

  async function action(endpoint: 'call' | 'start-consultation' | 'complete') {
    if (!next) return;
    setSavingId(next.id);
    setError('');
    try {
      await api<QueueToken>(`/queue/${next.id}/${endpoint}`, { method: 'POST' });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update queue token');
    } finally {
      setSavingId('');
    }
  }

  return <Card><CardHeader title="Next patient" description="Doctor-scoped queue card for called and waiting patients." />{error ? <p className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p> : null}{loading ? <p className="text-sm text-muted">Loading queue…</p> : !next ? <EmptyState title="No queued patients" description="Reception check-ins will appear here." /> : <div className="rounded-2xl border border-slate-200 p-4"><div className="flex items-start justify-between"><div><p className="text-xs uppercase tracking-wide text-muted">Token</p><p className="text-4xl font-bold text-ink">{next.tokenNumber}</p></div><StatusBadge status={next.status} /></div><p className="mt-4 text-lg font-semibold text-ink">{next.appointment?.patient.user.name}</p><p className="text-sm text-muted">{next.appointment?.service?.name ?? 'Clinic visit'} · {next.appointment?.reason ?? 'No reason provided'}</p><div className="mt-4 flex flex-wrap gap-2">{next.status === 'WAITING' ? <Button disabled={savingId === next.id} onClick={() => void action('call')}>Call patient</Button> : null}{next.status === 'CALLED' ? <Button variant="secondary" disabled={savingId === next.id} onClick={() => void action('start-consultation')}>Start consultation</Button> : null}{next.status === 'IN_CONSULTATION' ? <Button variant="secondary" disabled={savingId === next.id} onClick={() => void action('complete')}>Complete token</Button> : null}</div></div>}</Card>;
}
