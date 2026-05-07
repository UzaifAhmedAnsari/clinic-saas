'use client';

import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, CheckCircle2, Clock, Stethoscope } from 'lucide-react';
import type { AppointmentStatus } from '@clinicops/shared';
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
import type { Appointment } from './types';

type RoleView = 'admin' | 'reception' | 'doctor' | 'patient';

type Props = {
  roleView: RoleView;
  title: string;
  description: string;
};

const statusOptions: { label: string; value: '' | AppointmentStatus }[] = [
  { label: 'All statuses', value: '' },
  { label: 'Pending', value: 'PENDING' },
  { label: 'Confirmed', value: 'CONFIRMED' },
  { label: 'Checked in', value: 'CHECKED_IN' },
  { label: 'In consultation', value: 'IN_CONSULTATION' },
  { label: 'Completed', value: 'COMPLETED' },
  { label: 'Cancelled', value: 'CANCELLED' },
  { label: 'No show', value: 'NO_SHOW' }
];

function actionSet(roleView: RoleView, appointment: Appointment) {
  if (roleView === 'patient') return appointment.status !== 'COMPLETED' && appointment.status !== 'CANCELLED' ? [{ label: 'Cancel', status: 'CANCELLED' as AppointmentStatus, variant: 'danger' as const }] : [];
  if (roleView === 'doctor') return [
    appointment.status === 'CHECKED_IN' || appointment.status === 'CONFIRMED' ? { label: 'Start consultation', status: 'IN_CONSULTATION' as AppointmentStatus, variant: 'secondary' as const } : null,
    appointment.status === 'IN_CONSULTATION' ? { label: 'Complete', status: 'COMPLETED' as AppointmentStatus, variant: 'primary' as const } : null
  ].filter(Boolean) as { label: string; status: AppointmentStatus; variant: 'primary' | 'secondary' | 'danger' }[];
  return [
    appointment.status === 'PENDING' ? { label: 'Confirm', status: 'CONFIRMED' as AppointmentStatus, variant: 'primary' as const } : null,
    appointment.status === 'CONFIRMED' ? { label: 'Check in', status: 'CHECKED_IN' as AppointmentStatus, variant: 'secondary' as const } : null,
    appointment.status !== 'COMPLETED' && appointment.status !== 'CANCELLED' ? { label: 'Cancel', status: 'CANCELLED' as AppointmentStatus, variant: 'danger' as const } : null,
    appointment.status === 'CONFIRMED' ? { label: 'No show', status: 'NO_SHOW' as AppointmentStatus, variant: 'secondary' as const } : null
  ].filter(Boolean) as { label: string; status: AppointmentStatus; variant: 'primary' | 'secondary' | 'danger' }[];
}

export function AppointmentManagementClient({ roleView, title, description }: Props) {
  const [clinics, setClinics] = useState<Clinic[]>([]);
  const [clinicId, setClinicId] = useState('');
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<'' | AppointmentStatus>('');
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [rescheduleId, setRescheduleId] = useState('');
  const [rescheduleStart, setRescheduleStart] = useState('');

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return appointments;
    return appointments.filter((appointment) => [appointment.patient.user.name, appointment.patient.user.email, appointment.doctor.user.name, appointment.service?.name ?? '', appointment.reason ?? ''].some((value) => value.toLowerCase().includes(needle)));
  }, [appointments, query]);

  const stats = useMemo(() => ({
    total: appointments.length,
    pending: appointments.filter((item) => item.status === 'PENDING').length,
    confirmed: appointments.filter((item) => item.status === 'CONFIRMED').length,
    completed: appointments.filter((item) => item.status === 'COMPLETED').length
  }), [appointments]);

  async function load(nextClinicId = clinicId, nextStatus = status) {
    setLoading(true);
    setError('');
    try {
      const clinicRows = await api<Clinic[]>('/clinics');
      setClinics(clinicRows);
      const activeClinicId = nextClinicId || clinicRows[0]?.id || '';
      setClinicId(activeClinicId);
      if (!activeClinicId) {
        setAppointments([]);
        return;
      }
      const rows = await api<Appointment[]>(`/clinics/${activeClinicId}/appointments?limit=100${nextStatus ? `&status=${nextStatus}` : ''}`);
      setAppointments(rows);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load appointments');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  async function changeClinic(id: string) {
    setClinicId(id);
    await load(id, status);
  }

  async function changeStatusFilter(nextStatus: '' | AppointmentStatus) {
    setStatus(nextStatus);
    await load(clinicId, nextStatus);
  }

  async function setAppointmentStatus(appointment: Appointment, nextStatus: AppointmentStatus) {
    setSavingId(appointment.id);
    setError('');
    setNotice('');
    try {
      await api<Appointment>(`/appointments/${appointment.id}/status`, { method: 'PATCH', body: JSON.stringify({ status: nextStatus, cancellationReason: nextStatus === 'CANCELLED' ? 'Cancelled from appointment board' : undefined }) });
      setNotice(`Appointment moved to ${nextStatus.replaceAll('_', ' ').toLowerCase()}.`);
      await load(clinicId, status);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update appointment');
    } finally {
      setSavingId('');
    }
  }

  async function submitReschedule(appointment: Appointment) {
    if (!rescheduleStart) return;
    setSavingId(appointment.id);
    setError('');
    setNotice('');
    try {
      const start = new Date(rescheduleStart);
      const duration = new Date(appointment.endTime).getTime() - new Date(appointment.startTime).getTime();
      const end = new Date(start.getTime() + duration);
      await api<Appointment>(`/appointments/${appointment.id}/reschedule`, { method: 'PATCH', body: JSON.stringify({ startTime: start.toISOString(), endTime: end.toISOString() }) });
      setNotice('Appointment rescheduled. Patient requests return to pending; staff reschedules keep current status.');
      setRescheduleId('');
      setRescheduleStart('');
      await load(clinicId, status);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reschedule appointment');
    } finally {
      setSavingId('');
    }
  }

  if (loading) return <LoadingSkeleton />;
  if (error && !clinicId) return <ErrorState message={error} />;
  if (!clinicId) return <EmptyState title="No clinic access" description="Join or create a clinic before using appointment operations." />;

  return <div className="space-y-6">
    <div className="flex flex-wrap items-start justify-between gap-4"><div><h2 className="text-3xl font-bold tracking-tight text-ink">{title}</h2><p className="mt-1 text-sm text-muted">{description}</p></div>{clinics.length > 1 ? <select className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm" value={clinicId} onChange={(event) => void changeClinic(event.target.value)}>{clinics.map((clinic) => <option key={clinic.id} value={clinic.id}>{clinic.name}</option>)}</select> : null}</div>

    <div className="grid gap-4 md:grid-cols-4"><StatCard label="Total" value={stats.total} icon={CalendarDays} helper="Current filter" /><StatCard label="Pending" value={stats.pending} icon={Clock} helper="Needs confirmation" /><StatCard label="Confirmed" value={stats.confirmed} icon={CheckCircle2} helper="Ready for visit" /><StatCard label="Completed" value={stats.completed} icon={Stethoscope} helper="Finished visits" /></div>

    <Card><CardHeader title="Appointment board" description="Connected to real appointment API, conflict checks, status changes, and rescheduling." action={<div className="flex flex-wrap gap-2"><SearchInput value={query} onChange={setQuery} placeholder="Search appointments" /><select className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm" value={status} onChange={(event) => void changeStatusFilter(event.target.value as '' | AppointmentStatus)}>{statusOptions.map((item) => <option key={item.value || 'all'} value={item.value}>{item.label}</option>)}</select></div>} />
      {error ? <p className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p> : null}{notice ? <p className="mb-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</p> : null}
      {filtered.length === 0 ? <EmptyState title="No appointments found" description="Try changing the status filter, search term, or book a new appointment." /> : <div className="overflow-hidden rounded-2xl border border-slate-200"><table className="min-w-full divide-y divide-slate-200 text-sm"><thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Time</th><th className="px-4 py-3">Patient</th><th className="px-4 py-3">Doctor</th><th className="px-4 py-3">Service</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Actions</th></tr></thead><tbody className="divide-y divide-slate-100 bg-white">{filtered.map((appointment) => <tr key={appointment.id} className="align-top"><td className="px-4 py-4 font-medium text-ink">{formatDate(appointment.startTime)}<p className="mt-1 text-xs text-muted">{new Date(appointment.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}–{new Date(appointment.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p></td><td className="px-4 py-4"><p className="font-medium text-ink">{appointment.patient.user.name}</p><p className="text-xs text-muted">{appointment.patient.user.email}</p><p className="mt-1 max-w-52 text-xs text-slate-500">{appointment.reason || 'No reason provided'}</p></td><td className="px-4 py-4"><p className="font-medium text-ink">{appointment.doctor.user.name}</p><p className="text-xs text-muted">{appointment.doctor.specialization}</p></td><td className="px-4 py-4">{appointment.service?.name ?? 'Unassigned'}</td><td className="px-4 py-4"><StatusBadge status={appointment.status} />{appointment.queueToken ? <p className="mt-2 text-xs text-muted">Token {appointment.queueToken.tokenNumber}</p> : null}</td><td className="px-4 py-4"><div className="flex flex-wrap gap-2">{actionSet(roleView, appointment).map((action) => <Button key={action.status} type="button" variant={action.variant} disabled={savingId === appointment.id} onClick={() => void setAppointmentStatus(appointment, action.status)}>{action.label}</Button>)}{roleView === 'doctor' && ['CONFIRMED', 'CHECKED_IN', 'IN_CONSULTATION'].includes(appointment.status) ? <a className="inline-flex h-10 items-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-ink hover:bg-slate-50" href={`/doctor/consultations/${appointment.id}`}>Open consultation</a> : null}{roleView !== 'doctor' && appointment.status !== 'COMPLETED' && appointment.status !== 'CANCELLED' ? <Button type="button" variant="ghost" onClick={() => { setRescheduleId(rescheduleId === appointment.id ? '' : appointment.id); setRescheduleStart(''); }}>Reschedule</Button> : null}</div>{rescheduleId === appointment.id ? <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3"><input className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" type="datetime-local" value={rescheduleStart} onChange={(event) => setRescheduleStart(event.target.value)} /><Button className="mt-2" variant="secondary" disabled={savingId === appointment.id || !rescheduleStart} onClick={() => void submitReschedule(appointment)}>Save new time</Button></div> : null}</td></tr>)}</tbody></table></div>}
    </Card>
  </div>;
}
