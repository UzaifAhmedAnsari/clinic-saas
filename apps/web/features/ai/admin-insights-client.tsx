'use client';

import { useEffect, useState } from 'react';
import { BrainCircuit, RefreshCw } from 'lucide-react';
import { ErrorState } from '@/components/common/error-state';
import { LoadingSkeleton } from '@/components/common/loading-skeleton';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import type { Clinic } from '@/features/clinics/types';
import { api } from '@/lib/api-client';
import { AiOutputCard } from './ai-output-card';
import type { AiLog, AiWorkflowResponse } from './types';

export function AdminInsightsClient({ compact = false }: { compact?: boolean }) {
  const [clinics, setClinics] = useState<Clinic[]>([]);
  const [clinicId, setClinicId] = useState('');
  const [dateFrom, setDateFrom] = useState(() => new Date(Date.now() - 7 * 24 * 60 * 60_000).toISOString().slice(0, 10));
  const [dateTo, setDateTo] = useState(() => new Date().toISOString().slice(0, 10));
  const [result, setResult] = useState<AiWorkflowResponse | null>(null);
  const [logs, setLogs] = useState<AiLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  async function load() {
    setLoading(true);
    setError('');
    try {
      const rows = await api<Clinic[]>('/clinics');
      setClinics(rows);
      const selected = clinicId || rows[0]?.id || '';
      setClinicId(selected);
      if (selected) {
        const recentLogs = await api<AiLog[]>(`/clinics/${selected}/ai/logs?feature=admin-insights&limit=5`).catch(() => []);
        setLogs(recentLogs);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load AI insights');
    } finally {
      setLoading(false);
    }
  }

  async function generate() {
    if (!clinicId) return;
    setGenerating(true);
    setError('');
    try {
      const response = await api<AiWorkflowResponse>('/ai/admin-insights', {
        method: 'POST',
        body: JSON.stringify({ clinicId, dateFrom, dateTo, includeFinancials: true })
      });
      setResult(response);
      const recentLogs = await api<AiLog[]>(`/clinics/${clinicId}/ai/logs?feature=admin-insights&limit=5`).catch(() => []);
      setLogs(recentLogs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate AI insights');
    } finally {
      setGenerating(false);
    }
  }

  useEffect(() => { void load(); }, []);

  if (loading) return <LoadingSkeleton />;
  if (error && !result) return <ErrorState message={error} />;

  return <div className="space-y-6">
    <Card>
      <CardHeader title="AI operations insights" description="Summaries are generated from appointment, queue, and billing metrics only." action={<Button type="button" variant="secondary" onClick={() => void load()}><RefreshCw className="mr-2 h-4 w-4" />Refresh</Button>} />
      {error ? <p className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p> : null}
      <div className="grid gap-3 md:grid-cols-[1fr_auto_auto_auto] md:items-end">
        <label className="text-sm font-medium text-slate-700">Clinic<select className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" value={clinicId} onChange={(event) => setClinicId(event.target.value)}>{clinics.map((clinic) => <option key={clinic.id} value={clinic.id}>{clinic.name}</option>)}</select></label>
        <label className="text-sm font-medium text-slate-700">From<input className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" type="date" value={dateFrom} onChange={(event) => setDateFrom(event.target.value)} /></label>
        <label className="text-sm font-medium text-slate-700">To<input className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" type="date" value={dateTo} onChange={(event) => setDateTo(event.target.value)} /></label>
        <Button type="button" disabled={generating || !clinicId} onClick={() => void generate()}><BrainCircuit className="mr-2 h-4 w-4" />{generating ? 'Generating...' : 'Generate'}</Button>
      </div>
      <p className="mt-4 rounded-2xl bg-slate-50 p-3 text-xs text-slate-600">Administrative insights only. The AI workflow is not allowed to diagnose, prescribe, or produce medical advice.</p>
    </Card>

    <AiOutputCard title={compact ? 'AI weekly summary' : 'Generated admin insights'} description="Mock AI works without an API key; provider output is normalized into structured JSON." output={result?.output ?? null} provider={result?.provider} />

    {!compact ? <Card><CardHeader title="Recent AI logs" description="Each AI run is stored with feature, provider, actor, and clinic scope." />
      {logs.length === 0 ? <p className="text-sm text-muted">No AI logs yet.</p> : <div className="overflow-hidden rounded-2xl border border-slate-200"><table className="min-w-full divide-y divide-slate-200 text-sm"><thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Feature</th><th className="px-4 py-3">Provider</th><th className="px-4 py-3">User</th><th className="px-4 py-3">Created</th></tr></thead><tbody className="divide-y divide-slate-100 bg-white">{logs.map((log) => <tr key={log.id}><td className="px-4 py-3 font-medium">{log.feature}</td><td className="px-4 py-3">{log.provider}</td><td className="px-4 py-3">{log.user?.name ?? 'Unknown'}</td><td className="px-4 py-3">{new Date(log.createdAt).toLocaleString()}</td></tr>)}</tbody></table></div>}
    </Card> : null}
  </div>;
}
