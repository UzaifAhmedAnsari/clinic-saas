'use client';

import { useEffect, useMemo, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import { BellRing, CheckCircle2, Clock, Radio } from 'lucide-react';
import type { QueueStatus } from '@clinicops/shared';
import { EmptyState } from '@/components/common/empty-state';
import { ErrorState } from '@/components/common/error-state';
import { LoadingSkeleton } from '@/components/common/loading-skeleton';
import { SearchInput } from '@/components/common/search-input';
import { StatCard } from '@/components/common/stat-card';
import { StatusBadge } from '@/components/common/status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import type { Clinic } from '@/features/clinics/types';
import { api } from '@/lib/api-client';
import { formatDate } from '@/lib/utils';
import type { QueueToken } from './types';

const SOCKET_URL = (process.env.NEXT_PUBLIC_SOCKET_URL ?? process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000').replace('/api/v1', '');

const statusOptions: { label: string; value: '' | QueueStatus }[] = [
  { label: 'Active queue', value: '' },
  { label: 'Waiting', value: 'WAITING' },
  { label: 'Called', value: 'CALLED' },
  { label: 'In consultation', value: 'IN_CONSULTATION' },
  { label: 'Skipped', value: 'SKIPPED' },
  { label: 'Completed', value: 'COMPLETED' },
  { label: 'Cancelled', value: 'CANCELLED' }
];

type RoleView = 'reception' | 'doctor' | 'patient';

type Props = {
  roleView?: RoleView;
  title?: string;
  description?: string;
};

function patientName(token: QueueToken) {
  return token.appointment?.patient.user.name ?? 'Walk-in patient';
}

function doctorName(token: QueueToken) {
  return token.appointment?.doctor.user.name ?? 'Unassigned doctor';
}

function availableActions(roleView: RoleView, token: QueueToken) {
  if (roleView === 'patient') return [];
  return [
    token.status === 'WAITING' || token.status === 'SKIPPED' ? { label: 'Call', endpoint: 'call', variant: 'primary' as const } : null,
    token.status === 'CALLED' ? { label: 'Start consult', endpoint: 'start-consultation', variant: 'secondary' as const } : null,
    token.status === 'WAITING' || token.status === 'CALLED' ? { label: 'Skip', status: 'SKIPPED' as QueueStatus, variant: 'ghost' as const } : null,
    token.status === 'IN_CONSULTATION' ? { label: 'Complete token', endpoint: 'complete', variant: 'secondary' as const } : null,
    !['COMPLETED', 'CANCELLED'].includes(token.status) ? { label: 'Cancel', status: 'CANCELLED' as QueueStatus, variant: 'danger' as const } : null
  ].filter(Boolean) as { label: string; endpoint?: string; status?: QueueStatus; variant: 'primary' | 'secondary' | 'ghost' | 'danger' }[];
}

export function QueueBoardClient({ roleView = 'reception', title = 'Live queue', description = 'Real-time check-ins, walk-ins, token calling, and consultation handoff.' }: Props) {
  const [clinics, setClinics] = useState<Clinic[]>([]);
  const [clinicId, setClinicId] = useState('');
  const [tokens, setTokens] = useState<QueueToken[]>([]);
  const [status, setStatus] = useState<'' | QueueStatus>('');
  const [query, setQuery] = useState('');
  const [includeCompleted, setIncludeCompleted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return tokens;
    return tokens.filter((token) => [token.tokenNumber, patientName(token), doctorName(token), token.appointment?.service?.name ?? '', token.appointment?.reason ?? ''].some((value) => value.toLowerCase().includes(needle)));
  }, [tokens, query]);

  const stats = useMemo(() => ({
    waiting: tokens.filter((item) => item.status === 'WAITING').length,
    called: tokens.filter((item) => item.status === 'CALLED').length,
    inConsultation: tokens.filter((item) => item.status === 'IN_CONSULTATION').length,
    completed: tokens.filter((item) => item.status === 'COMPLETED').length
  }), [tokens]);

  async function load(nextClinicId = clinicId, nextStatus = status, nextIncludeCompleted = includeCompleted) {
    setLoading(true);
    setError('');
    try {
      const clinicRows = await api<Clinic[]>('/clinics');
      setClinics(clinicRows);
      const activeClinicId = nextClinicId || clinicRows[0]?.id || '';
      setClinicId(activeClinicId);
      if (!activeClinicId) {
        setTokens([]);
        return;
      }
      const params = new URLSearchParams({ limit: '100', includeCompleted: String(nextIncludeCompleted) });
      if (nextStatus) params.set('status', nextStatus);
      const rows = await api<QueueToken[]>(`/clinics/${activeClinicId}/queue?${params.toString()}`);
      setTokens(rows);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load live queue');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  useEffect(() => {
    if (!clinicId || typeof window === 'undefined') return;
    const socket: Socket = io(SOCKET_URL, { transports: ['websocket', 'polling'] });
    const refresh = () => void load(clinicId, status, includeCompleted);
    socket.emit('clinic:join', clinicId);
    socket.on('queue:updated', refresh);
    socket.on('queue:token-called', refresh);
    socket.on('queue:token-completed', refresh);
    socket.on('appointment:checked-in', refresh);
    return () => {
      socket.emit('clinic:leave', clinicId);
      socket.disconnect();
    };
  }, [clinicId, status, includeCompleted]);

  async function changeClinic(id: string) {
    setClinicId(id);
    await load(id, status, includeCompleted);
  }

  async function changeStatus(nextStatus: '' | QueueStatus) {
    setStatus(nextStatus);
    await load(clinicId, nextStatus, includeCompleted);
  }

  async function toggleCompleted(nextValue: boolean) {
    setIncludeCompleted(nextValue);
    await load(clinicId, status, nextValue);
  }

  async function act(token: QueueToken, action: { endpoint?: string; status?: QueueStatus; label: string }) {
    setSavingId(token.id);
    setError('');
    setNotice('');
    try {
      if (action.endpoint) {
        await api<QueueToken>(`/queue/${token.id}/${action.endpoint}`, { method: 'POST' });
      } else if (action.status) {
        await api<QueueToken>(`/queue/${token.id}/status`, { method: 'PATCH', body: JSON.stringify({ status: action.status }) });
      }
      setNotice(`${token.tokenNumber}: ${action.label} completed.`);
      await load(clinicId, status, includeCompleted);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update queue token');
    } finally {
      setSavingId('');
    }
  }

  if (loading) return <LoadingSkeleton />;
  if (error && !clinicId) return <ErrorState message={error} />;
  if (!clinicId) return <EmptyState title="No clinic access" description="Join or create a clinic before using the live queue." />;

  return <div className="space-y-6">
    <div className="flex flex-wrap items-start justify-between gap-4"><div><h2 className="text-3xl font-bold tracking-tight text-ink">{title}</h2><p className="mt-1 text-sm text-muted">{description}</p></div>{clinics.length > 1 ? <select className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm" value={clinicId} onChange={(event) => void changeClinic(event.target.value)}>{clinics.map((clinic) => <option key={clinic.id} value={clinic.id}>{clinic.name}</option>)}</select> : null}</div>

    <div className="grid gap-4 md:grid-cols-4"><StatCard label="Waiting" value={stats.waiting} helper="Ready to call" /><StatCard label="Called" value={stats.called} icon={BellRing} helper="Patient notified" /><StatCard label="In consult" value={stats.inConsultation} helper="With doctor" /><StatCard label="Completed" value={stats.completed} icon={CheckCircle2} helper="Queue handoff done" /></div>

    <Card><CardHeader title="Token board" description="Socket.io refreshes this board when reception or doctors change queue state." action={<div className="flex flex-wrap gap-2"><SearchInput value={query} onChange={setQuery} placeholder="Search queue" /><select className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm" value={status} onChange={(event) => void changeStatus(event.target.value as '' | QueueStatus)}>{statusOptions.map((item) => <option key={item.value || 'active'} value={item.value}>{item.label}</option>)}</select><label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600"><input type="checkbox" checked={includeCompleted} onChange={(event) => void toggleCompleted(event.target.checked)} /> Include completed</label></div>} />
      {error ? <p className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p> : null}{notice ? <p className="mb-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</p> : null}
      {filtered.length === 0 ? <EmptyState title="No queue tokens" description="Check in a confirmed appointment or create a walk-in token." /> : <div className="grid gap-4 lg:grid-cols-2">{filtered.map((token) => <div key={token.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-soft"><div className="flex items-start justify-between gap-3"><div><p className="text-xs uppercase tracking-wide text-muted">Token</p><p className="text-3xl font-bold text-ink">{token.tokenNumber}</p></div><StatusBadge status={token.status} /></div><div className="mt-4 grid gap-3 text-sm md:grid-cols-2"><div><p className="text-xs text-muted">Patient</p><p className="font-medium text-ink">{patientName(token)}</p><p className="text-xs text-muted">{token.appointment?.patient.user.email}</p></div><div><p className="text-xs text-muted">Doctor</p><p className="font-medium text-ink">{doctorName(token)}</p><p className="text-xs text-muted">{token.appointment?.doctor.specialization}</p></div><div><p className="text-xs text-muted">Service</p><p className="font-medium text-ink">{token.appointment?.service?.name ?? 'Walk-in visit'}</p></div><div><p className="text-xs text-muted">Created</p><p className="font-medium text-ink">{formatDate(token.createdAt)}</p></div></div>{token.appointment?.reason ? <p className="mt-3 rounded-xl bg-slate-50 p-3 text-sm text-slate-600">{token.appointment.reason}</p> : null}{availableActions(roleView, token).length > 0 ? <div className="mt-4 flex flex-wrap gap-2">{availableActions(roleView, token).map((action) => <Button key={action.label} type="button" variant={action.variant} disabled={savingId === token.id} onClick={() => void act(token, action)}>{action.label}</Button>)}</div> : null}</div>)}</div>}
    </Card>
  </div>;
}
