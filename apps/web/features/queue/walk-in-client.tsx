'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { UserPlus } from 'lucide-react';
import { EmptyState } from '@/components/common/empty-state';
import { ErrorState } from '@/components/common/error-state';
import { LoadingSkeleton } from '@/components/common/loading-skeleton';
import { StatCard } from '@/components/common/stat-card';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import type { Clinic } from '@/features/clinics/types';
import type { DoctorProfile, ClinicService } from '@/features/doctors/types';
import { api } from '@/lib/api-client';
import type { QueueToken } from './types';

export function WalkInClient() {
  const [clinics, setClinics] = useState<Clinic[]>([]);
  const [clinicId, setClinicId] = useState('');
  const [doctors, setDoctors] = useState<DoctorProfile[]>([]);
  const [services, setServices] = useState<ClinicService[]>([]);
  const [recentTokens, setRecentTokens] = useState<QueueToken[]>([]);
  const [form, setForm] = useState({ patientName: '', patientEmail: '', patientPhone: '', doctorId: '', serviceId: '', reason: 'Walk-in visit' });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function load(nextClinicId = clinicId) {
    setLoading(true);
    setError('');
    try {
      const clinicRows = await api<Clinic[]>('/clinics');
      setClinics(clinicRows);
      const activeClinicId = nextClinicId || clinicRows[0]?.id || '';
      setClinicId(activeClinicId);
      if (!activeClinicId) return;
      const [doctorRows, serviceRows, queueRows] = await Promise.all([
        api<DoctorProfile[]>(`/clinics/${activeClinicId}/doctors`),
        api<ClinicService[]>(`/clinics/${activeClinicId}/services`),
        api<QueueToken[]>(`/clinics/${activeClinicId}/queue?limit=6`)
      ]);
      setDoctors(doctorRows);
      setServices(serviceRows);
      setRecentTokens(queueRows);
      setForm((current) => ({ ...current, doctorId: current.doctorId || doctorRows[0]?.id || '', serviceId: current.serviceId || serviceRows[0]?.id || '' }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load walk-in setup');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  async function changeClinic(id: string) {
    setClinicId(id);
    setForm({ patientName: '', patientEmail: '', patientPhone: '', doctorId: '', serviceId: '', reason: 'Walk-in visit' });
    await load(id);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    setNotice('');
    try {
      const token = await api<QueueToken>(`/clinics/${clinicId}/queue`, {
        method: 'POST',
        body: JSON.stringify({ ...form, serviceId: form.serviceId || undefined, patientPhone: form.patientPhone || undefined })
      });
      setNotice(`Created walk-in token ${token.tokenNumber} for ${form.patientName}.`);
      setForm({ patientName: '', patientEmail: '', patientPhone: '', doctorId: form.doctorId, serviceId: form.serviceId, reason: 'Walk-in visit' });
      await load(clinicId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create walk-in token');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <LoadingSkeleton />;
  if (error && !clinicId) return <ErrorState message={error} />;
  if (!clinicId) return <EmptyState title="No clinic access" description="Join or create a clinic before creating walk-ins." />;

  return <div className="space-y-6"><div className="flex flex-wrap items-start justify-between gap-4"><div><h2 className="text-3xl font-bold tracking-tight text-ink">Walk-ins</h2><p className="mt-1 text-sm text-muted">Create same-day patient records, checked-in appointments, and queue tokens from one reception form.</p></div>{clinics.length > 1 ? <select className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm" value={clinicId} onChange={(event) => void changeClinic(event.target.value)}>{clinics.map((clinic) => <option key={clinic.id} value={clinic.id}>{clinic.name}</option>)}</select> : null}</div>
    <div className="grid gap-4 md:grid-cols-3"><StatCard label="Doctors" value={doctors.length} icon={UserPlus} helper="Active clinic doctors" /><StatCard label="Services" value={services.length} icon={UserPlus} helper="Available pricing items" /><StatCard label="Active tokens" value={recentTokens.length} icon={UserPlus} helper="Current queue" /></div>
    <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]"><Card><CardHeader title="Create walk-in token" description="The API creates or reuses the patient, creates a checked-in appointment, and emits live queue events." />{error ? <p className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p> : null}{notice ? <p className="mb-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</p> : null}<form className="grid gap-4" onSubmit={(event) => void submit(event)}><label className="grid gap-1 text-sm font-medium text-slate-700">Patient name<input className="rounded-xl border border-slate-200 px-3 py-2" required minLength={2} value={form.patientName} onChange={(event) => setForm({ ...form, patientName: event.target.value })} /></label><label className="grid gap-1 text-sm font-medium text-slate-700">Patient email<input className="rounded-xl border border-slate-200 px-3 py-2" required type="email" value={form.patientEmail} onChange={(event) => setForm({ ...form, patientEmail: event.target.value })} /></label><label className="grid gap-1 text-sm font-medium text-slate-700">Phone<input className="rounded-xl border border-slate-200 px-3 py-2" value={form.patientPhone} onChange={(event) => setForm({ ...form, patientPhone: event.target.value })} /></label><label className="grid gap-1 text-sm font-medium text-slate-700">Doctor<select className="rounded-xl border border-slate-200 px-3 py-2" required value={form.doctorId} onChange={(event) => setForm({ ...form, doctorId: event.target.value })}>{doctors.map((doctor) => <option key={doctor.id} value={doctor.id}>{doctor.user.name} — {doctor.specialization}</option>)}</select></label><label className="grid gap-1 text-sm font-medium text-slate-700">Service<select className="rounded-xl border border-slate-200 px-3 py-2" value={form.serviceId} onChange={(event) => setForm({ ...form, serviceId: event.target.value })}><option value="">No service yet</option>{services.map((service) => <option key={service.id} value={service.id}>{service.name} · {service.durationMins} mins</option>)}</select></label><label className="grid gap-1 text-sm font-medium text-slate-700">Reason<textarea className="min-h-24 rounded-xl border border-slate-200 px-3 py-2" value={form.reason} onChange={(event) => setForm({ ...form, reason: event.target.value })} /></label><Button type="submit" disabled={submitting || !form.doctorId}>{submitting ? 'Creating token…' : 'Create walk-in token'}</Button></form></Card><Card><CardHeader title="Recent active tokens" description="New walk-ins appear on the live queue board immediately." />{recentTokens.length === 0 ? <EmptyState title="No active tokens" description="Create a walk-in or check in an appointment." /> : <div className="space-y-3">{recentTokens.map((token) => <div key={token.id} className="rounded-xl border border-slate-200 p-3"><div className="flex items-center justify-between"><p className="font-bold text-ink">{token.tokenNumber}</p><span className="text-xs text-muted">{token.status.replaceAll('_', ' ')}</span></div><p className="mt-1 text-sm text-slate-600">{token.appointment?.patient.user.name}</p><p className="text-xs text-muted">{token.appointment?.doctor.user.name}</p></div>)}</div>}</Card></div>
  </div>;
}
