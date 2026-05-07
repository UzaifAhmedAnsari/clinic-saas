'use client';

import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, Clock, DollarSign, Stethoscope, UserPlus } from 'lucide-react';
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
import { formatMoney } from '@/lib/utils';
import { AvailabilityEditor } from './availability-editor';
import { ServiceManagement } from './service-management';
import type { ClinicService, DoctorProfile } from './types';
import { dayNames } from './types';

type DoctorForm = { name: string; email: string; phone: string; specialization: string; bio: string; consultationFee: string };
const blankDoctor: DoctorForm = { name: '', email: '', phone: '', specialization: 'Family Medicine', bio: '', consultationFee: '80' };

export function DoctorManagementClient() {
  const [clinics, setClinics] = useState<Clinic[]>([]);
  const [clinicId, setClinicId] = useState('');
  const [doctors, setDoctors] = useState<DoctorProfile[]>([]);
  const [services, setServices] = useState<ClinicService[]>([]);
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [query, setQuery] = useState('');
  const [form, setForm] = useState<DoctorForm>(blankDoctor);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const selectedDoctor = doctors.find((doctor) => doctor.id === selectedDoctorId) ?? doctors[0];
  const activeDoctors = doctors.filter((doctor) => doctor.isActive);
  const avgFee = activeDoctors.length ? activeDoctors.reduce((sum, doctor) => sum + Number(doctor.consultationFee), 0) / activeDoctors.length : 0;
  const availabilityBlocks = activeDoctors.reduce((sum, doctor) => sum + doctor.availabilities.filter((row) => row.isActive).length, 0);

  const filteredDoctors = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return doctors;
    return doctors.filter((doctor) => [doctor.user.name, doctor.user.email, doctor.specialization].some((value) => value.toLowerCase().includes(needle)));
  }, [query, doctors]);

  async function load(nextClinicId = clinicId) {
    setLoading(true);
    setError('');
    try {
      const clinicRows = await api<Clinic[]>('/clinics');
      setClinics(clinicRows);
      const activeClinicId = nextClinicId || clinicRows[0]?.id || '';
      setClinicId(activeClinicId);
      if (!activeClinicId) {
        setDoctors([]);
        setServices([]);
        return;
      }
      const [doctorRows, serviceRows] = await Promise.all([
        api<DoctorProfile[]>(`/clinics/${activeClinicId}/doctors?includeInactive=true`),
        api<ClinicService[]>(`/clinics/${activeClinicId}/services?includeInactive=true`)
      ]);
      setDoctors(doctorRows);
      setServices(serviceRows);
      setSelectedDoctorId((current) => doctorRows.some((doctor) => doctor.id === current) ? current : doctorRows[0]?.id ?? '');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load doctors');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  async function changeClinic(id: string) {
    setClinicId(id);
    await load(id);
  }

  async function createDoctor(event: React.FormEvent) {
    event.preventDefault();
    if (!clinicId) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const doctor = await api<DoctorProfile>(`/clinics/${clinicId}/doctors`, {
        method: 'POST',
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          phone: form.phone || undefined,
          specialization: form.specialization,
          bio: form.bio || undefined,
          consultationFee: Number(form.consultationFee)
        })
      });
      setNotice('Doctor account created. Share the initial workspace credentials through your clinic onboarding process.');
      setForm(blankDoctor);
      await load(clinicId);
      setSelectedDoctorId(doctor.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create doctor');
    } finally {
      setSaving(false);
    }
  }

  async function updateDoctor(doctor: DoctorProfile, patch: Partial<{ specialization: string; consultationFee: number; isActive: boolean }>) {
    setError('');
    setNotice('');
    try {
      await api<DoctorProfile>(`/doctors/${doctor.id}`, { method: 'PATCH', body: JSON.stringify(patch) });
      setNotice('Doctor updated.');
      await load(clinicId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update doctor');
    }
  }

  if (loading) return <LoadingSkeleton />;
  if (error && !clinicId) return <ErrorState message={error} />;
  if (!clinicId) return <EmptyState title="No clinic access" description="Create or join a clinic before adding doctors and services." />;

  return <div className="space-y-6">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div><h2 className="text-3xl font-bold tracking-tight text-ink">Doctors, services, and availability</h2><p className="mt-1 text-sm text-muted">Phase 3 vertical slice: clinic providers, pricing, weekly hours, and slot generation.</p></div>
      {clinics.length > 1 ? <select className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm" value={clinicId} onChange={(event) => void changeClinic(event.target.value)}>{clinics.map((clinic) => <option key={clinic.id} value={clinic.id}>{clinic.name}</option>)}</select> : null}
    </div>

    <div className="grid gap-4 md:grid-cols-4">
      <StatCard label="Active doctors" value={activeDoctors.length} icon={Stethoscope} helper="Provider profiles" />
      <StatCard label="Services" value={services.filter((service) => service.isActive).length} icon={DollarSign} helper="Active billable services" />
      <StatCard label="Availability blocks" value={availabilityBlocks} icon={CalendarDays} helper="Weekly active blocks" />
      <StatCard label="Average fee" value={formatMoney(avgFee)} icon={Clock} helper="Active doctor average" />
    </div>

    <Card>
      <CardHeader title="Add doctor" description="Creates the user, doctor profile, and clinic membership in one scoped action." action={<UserPlus className="h-5 w-5 text-cyan-600" />} />
      <form onSubmit={createDoctor} className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <label className="text-sm font-medium text-slate-700">Name<input className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} minLength={2} required /></label>
        <label className="text-sm font-medium text-slate-700">Email<input className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required /></label>
        <label className="text-sm font-medium text-slate-700">Phone<input className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} /></label>
        <label className="text-sm font-medium text-slate-700">Specialization<input className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" value={form.specialization} onChange={(event) => setForm({ ...form, specialization: event.target.value })} minLength={2} required /></label>
        <label className="text-sm font-medium text-slate-700">Consultation fee<input className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" type="number" min="0" step="0.01" value={form.consultationFee} onChange={(event) => setForm({ ...form, consultationFee: event.target.value })} required /></label>
        <label className="text-sm font-medium text-slate-700 xl:col-span-3">Bio<textarea className="mt-1 min-h-20 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" value={form.bio} onChange={(event) => setForm({ ...form, bio: event.target.value })} /></label>
        <div className="md:col-span-2 xl:col-span-3"><Button disabled={saving}>{saving ? 'Creating...' : 'Create doctor'}</Button></div>
      </form>
      {error ? <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p> : null}
      {notice ? <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</p> : null}
    </Card>

    <Card>
      <CardHeader title="Services and pricing" description="Manage active services used by appointment duration and billing." />
      <ServiceManagement clinicId={clinicId} services={services} onChanged={() => load(clinicId)} />
    </Card>

    <Card>
      <CardHeader title="Doctor directory" description="Search, filter, and select a doctor for profile and availability management." action={<SearchInput value={query} onChange={setQuery} placeholder="Search doctors" />} />
      {filteredDoctors.length === 0 ? <EmptyState title="No doctors found" description="Create a doctor or clear the current search." /> : <div className="grid gap-3 lg:grid-cols-2 xl:grid-cols-3">
        {filteredDoctors.map((doctor) => <button key={doctor.id} type="button" onClick={() => setSelectedDoctorId(doctor.id)} className={`rounded-2xl border bg-white p-4 text-left transition hover:-translate-y-0.5 hover:shadow-soft ${selectedDoctor?.id === doctor.id ? 'border-cyan-400 ring-2 ring-cyan-100' : 'border-slate-200'}`}>
          <div className="flex items-start justify-between gap-2"><div><p className="font-semibold text-ink">{doctor.user.name}</p><p className="text-sm text-muted">{doctor.specialization}</p></div><StatusBadge status={doctor.isActive ? 'ACTIVE' : 'INACTIVE'} /></div>
          <p className="mt-3 text-sm text-muted">{doctor.user.email}</p>
          <div className="mt-4 flex items-center justify-between text-sm"><span className="font-semibold text-ink">{formatMoney(doctor.consultationFee)}</span><span className="text-muted">{doctor.availabilities.filter((row) => row.isActive).length} blocks</span></div>
        </button>)}
      </div>}
    </Card>

    {selectedDoctor ? <Card>
      <CardHeader title={`${selectedDoctor.user.name} profile`} description="Edit provider status and manage weekly availability." action={<StatusBadge status={selectedDoctor.isActive ? 'ACTIVE' : 'INACTIVE'} />} />
      <div className="grid gap-4 lg:grid-cols-[1fr_260px]">
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-sm text-muted">Specialization</p>
          <input className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" defaultValue={selectedDoctor.specialization} onBlur={(event) => event.target.value !== selectedDoctor.specialization ? void updateDoctor(selectedDoctor, { specialization: event.target.value }) : undefined} />
          <p className="mt-4 text-sm text-muted">Weekly active days</p>
          <p className="mt-1 text-sm font-medium text-ink">{Array.from(new Set(selectedDoctor.availabilities.filter((row) => row.isActive).map((row) => dayNames[row.dayOfWeek]))).join(', ') || 'No active hours'}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <label className="text-sm font-medium text-slate-700">Fee
            <input className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" type="number" min="0" step="0.01" defaultValue={String(selectedDoctor.consultationFee)} onBlur={(event) => Number(event.target.value) !== Number(selectedDoctor.consultationFee) ? void updateDoctor(selectedDoctor, { consultationFee: Number(event.target.value) }) : undefined} />
          </label>
          <div className="mt-4 flex gap-2"><Button type="button" variant={selectedDoctor.isActive ? 'danger' : 'secondary'} onClick={() => void updateDoctor(selectedDoctor, { isActive: !selectedDoctor.isActive })}>{selectedDoctor.isActive ? 'Deactivate' : 'Reactivate'}</Button></div>
        </div>
      </div>
      <div className="mt-6"><AvailabilityEditor key={selectedDoctor.id} doctorId={selectedDoctor.id} initialAvailability={selectedDoctor.availabilities} services={services} /></div>
    </Card> : null}
  </div>;
}
