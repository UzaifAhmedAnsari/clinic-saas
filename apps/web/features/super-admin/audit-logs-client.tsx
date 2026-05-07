'use client';

import { useEffect, useMemo, useState } from 'react';
import { Activity, Database, Search, ShieldCheck } from 'lucide-react';
import { EmptyState } from '@/components/common/empty-state';
import { ErrorState } from '@/components/common/error-state';
import { LoadingSkeleton } from '@/components/common/loading-skeleton';
import { SearchInput } from '@/components/common/search-input';
import { StatCard } from '@/components/common/stat-card';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import { api } from '@/lib/api-client';

type AuditLog = {
  id: string;
  clinicId?: string | null;
  userId?: string | null;
  action: string;
  entity: string;
  entityId?: string | null;
  metadata?: unknown;
  createdAt: string;
  clinic?: { id: string; name: string; slug: string } | null;
  user?: { id: string; name: string; email: string; role: string } | null;
};

export function AuditLogsClient() {
  const [rows, setRows] = useState<AuditLog[]>([]);
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(50);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return rows;
    return rows.filter((row) => [row.action, row.entity, row.entityId ?? '', row.clinic?.name ?? '', row.user?.email ?? '', row.user?.name ?? ''].some((value) => value.toLowerCase().includes(needle)));
  }, [rows, query]);

  async function load() {
    setRefreshing(true);
    setError('');
    try {
      setRows(await api<AuditLog[]>(`/audit-logs?limit=${limit}`));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load audit logs');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => { void load(); }, [limit]);

  if (loading) return <LoadingSkeleton />;
  if (error && rows.length === 0) return <ErrorState message={error} />;

  return <div className="space-y-6">
    <div className="flex flex-wrap items-start justify-between gap-4"><div><h2 className="text-3xl font-bold tracking-tight text-ink">Audit logs</h2><p className="mt-1 text-sm text-muted">Platform-level activity stream for clinic, appointment, queue, billing, consultation, AI, and analytics actions.</p></div><Button type="button" variant="secondary" disabled={refreshing} onClick={() => void load()}>{refreshing ? 'Refreshing...' : 'Refresh'}</Button></div>
    {error ? <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p> : null}

    <div className="grid gap-4 md:grid-cols-3">
      <StatCard label="Loaded logs" value={rows.length} icon={Database} helper={`Limit ${limit}`} />
      <StatCard label="Search results" value={filtered.length} icon={Search} helper="Current filter" />
      <StatCard label="Protected view" value="Super Admin" icon={ShieldCheck} helper="RBAC guarded" />
    </div>

    <Card>
      <CardHeader title="Activity stream" description="Newest logs first. Use search for action, entity, clinic, or actor." action={<div className="flex flex-wrap gap-2"><SearchInput value={query} onChange={setQuery} placeholder="Search audit logs" /><select className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm" value={limit} onChange={(event) => setLimit(Number(event.target.value))}><option value={25}>25</option><option value={50}>50</option><option value={100}>100</option></select></div>} />
      {filtered.length === 0 ? <EmptyState title="No audit logs found" description="Run workflow activity or clear the current search." /> : <div className="overflow-x-auto rounded-2xl border border-slate-200">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Time</th><th className="px-4 py-3">Action</th><th className="px-4 py-3">Entity</th><th className="px-4 py-3">Clinic</th><th className="px-4 py-3">Actor</th></tr></thead>
          <tbody className="divide-y divide-slate-100 bg-white">{filtered.map((row) => <tr key={row.id}><td className="px-4 py-3 whitespace-nowrap">{new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(row.createdAt))}</td><td className="px-4 py-3"><p className="font-medium text-ink">{row.action}</p><p className="text-xs text-muted">{row.entityId ?? 'No entity id'}</p></td><td className="px-4 py-3"><span className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700"><Activity className="h-3 w-3" />{row.entity}</span></td><td className="px-4 py-3">{row.clinic?.name ?? 'Platform'}</td><td className="px-4 py-3"><p className="font-medium text-ink">{row.user?.name ?? 'System'}</p><p className="text-xs text-muted">{row.user?.email ?? 'No user'}</p></td></tr>)}</tbody>
        </table>
      </div>}
    </Card>
  </div>;
}
