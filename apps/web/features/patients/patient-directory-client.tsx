'use client';

import { useEffect, useMemo, useState } from 'react';
import { FileText, Receipt, Search, UserPlus, UsersRound } from 'lucide-react';
import { EmptyState } from '@/components/common/empty-state';
import { ErrorState } from '@/components/common/error-state';
import { LoadingSkeleton } from '@/components/common/loading-skeleton';
import { SearchInput } from '@/components/common/search-input';
import { StatCard } from '@/components/common/stat-card';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import type { Clinic } from '@/features/clinics/types';
import { api } from '@/lib/api-client';

type PatientRow = {
  id: string;
  clinicId?: string | null;
  dateOfBirth?: string | null;
  gender?: string | null;
  address?: string | null;
  emergencyContact?: string | null;
  createdAt: string;
  user: { id: string; name: string; email: string; phone?: string | null };
  _count?: { appointments: number; invoices: number; visitNotes: number; files: number };
};

type PatientForm = { name: string; email: string; phone: string; dateOfBirth: string; gender: string; address: string; emergencyContact: string };
const blankForm: PatientForm = { name: '', email: '', phone: '', dateOfBirth: '', gender: '', address: '', emergencyContact: '' };

function formatDateOnly(value?: string | null) {
  if (!value) return 'Not set';
  return new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' }).format(new Date(value));
}

export function PatientDirectoryClient({ title = 'Patients', description = 'Search patient records, create patient accounts, and open visit/billing workflows.' }: { title?: string; description?: string }) {
  const [clinics, setClinics] = useState<Clinic[]>([]);
  const [clinicId, setClinicId] = useState('');
  const [patients, setPatients] = useState<PatientRow[]>([]);
  const [form, setForm] = useState<PatientForm>(blankForm);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return patients;
    return patients.filter((patient) => [patient.user.name, patient.user.email, patient.user.phone ?? '', patient.gender ?? ''].some((value) => value.toLowerCase().includes(needle)));
  }, [patients, query]);

  const totals = useMemo(() => ({
    patients: patients.length,
    appointments: patients.reduce((sum, patient) => sum + (patient._count?.appointments ?? 0), 0),
    visitNotes: patients.reduce((sum, patient) => sum + (patient._count?.visitNotes ?? 0), 0),
    invoices: patients.reduce((sum, patient) => sum + (patient._count?.invoices ?? 0), 0)
  }), [patients]);

  async function load(nextClinicId = clinicId) {
    setLoading(true);
    setError('');
    try {
      const clinicRows = await api<Clinic[]>('/clinics');
      setClinics(clinicRows);
      const activeClinicId = nextClinicId || clinicRows[0]?.id || '';
      setClinicId(activeClinicId);
      if (!activeClinicId) {
        setPatients([]);
        return;
      }
      setPatients(await api<PatientRow[]>(`/clinics/${activeClinicId}/patients`));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load patients');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  async function changeClinic(id: string) {
    setClinicId(id);
    await load(id);
  }

  async function createPatient(event: React.FormEvent) {
    event.preventDefault();
    if (!clinicId) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await api<PatientRow>(`/clinics/${clinicId}/patients`, {
        method: 'POST',
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          phone: form.phone || undefined,
          dateOfBirth: form.dateOfBirth || undefined,
          gender: form.gender || undefined,
          address: form.address || undefined,
          emergencyContact: form.emergencyContact || undefined
        })
      });
      setForm(blankForm);
      setNotice('Patient account saved. Share onboarding credentials through your clinic process.');
      await load(clinicId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save patient');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <LoadingSkeleton />;
  if (error && !clinicId) return <ErrorState message={error} />;
  if (!clinicId) return <EmptyState title="No clinic access" description="Join or create a clinic before managing patients." />;

  return <div className="space-y-6">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div><h2 className="text-3xl font-bold tracking-tight text-ink">{title}</h2><p className="mt-1 text-sm text-muted">{description}</p></div>
      {clinics.length > 1 ? <select className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm" value={clinicId} onChange={(event) => void changeClinic(event.target.value)}>{clinics.map((clinic) => <option key={clinic.id} value={clinic.id}>{clinic.name}</option>)}</select> : null}
    </div>

    <div className="grid gap-4 md:grid-cols-4">
      <StatCard label="Patients" value={totals.patients} icon={UsersRound} helper="Clinic profiles" />
      <StatCard label="Appointments" value={totals.appointments} icon={Search} helper="Linked bookings" />
      <StatCard label="Visit notes" value={totals.visitNotes} icon={FileText} helper="Historical visits" />
      <StatCard label="Invoices" value={totals.invoices} icon={Receipt} helper="Billing records" />
    </div>

    <Card>
      <CardHeader title="Create patient" description="Creates or reuses a patient user/profile and adds clinic membership." action={<UserPlus className="h-5 w-5 text-cyan-600" />} />
      <form onSubmit={createPatient} className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <label className="text-sm font-medium text-slate-700">Name<input className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} minLength={2} required /></label>
        <label className="text-sm font-medium text-slate-700">Email<input className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required /></label>
        <label className="text-sm font-medium text-slate-700">Phone<input className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} /></label>
        <label className="text-sm font-medium text-slate-700">Date of birth<input className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" type="date" value={form.dateOfBirth} onChange={(event) => setForm({ ...form, dateOfBirth: event.target.value })} /></label>
        <label className="text-sm font-medium text-slate-700">Gender<input className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" value={form.gender} onChange={(event) => setForm({ ...form, gender: event.target.value })} /></label>
        <label className="text-sm font-medium text-slate-700">Emergency contact<input className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" value={form.emergencyContact} onChange={(event) => setForm({ ...form, emergencyContact: event.target.value })} /></label>
        <label className="text-sm font-medium text-slate-700 md:col-span-2 xl:col-span-3">Address<textarea className="mt-1 min-h-20 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} /></label>
        <div className="md:col-span-2 xl:col-span-3"><Button disabled={saving}>{saving ? 'Saving...' : 'Save patient'}</Button></div>
      </form>
      {error ? <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p> : null}
      {notice ? <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</p> : null}
    </Card>

    <Card>
      <CardHeader title="Patient directory" description="Clinic-scoped patient list with appointment, visit, file, and billing counts." action={<SearchInput value={query} onChange={setQuery} placeholder="Search patients" />} />
      {filtered.length === 0 ? <EmptyState title="No patients found" description="Create a patient or clear the current search." /> : <div className="overflow-x-auto rounded-2xl border border-slate-200">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Patient</th><th className="px-4 py-3">DOB</th><th className="px-4 py-3">Gender</th><th className="px-4 py-3">Appointments</th><th className="px-4 py-3">Visits</th><th className="px-4 py-3">Invoices</th><th className="px-4 py-3">Files</th></tr></thead>
          <tbody className="divide-y divide-slate-100 bg-white">{filtered.map((patient) => <tr key={patient.id}><td className="px-4 py-3"><p className="font-medium text-ink">{patient.user.name}</p><p className="text-xs text-muted">{patient.user.email}</p><p className="text-xs text-muted">{patient.user.phone ?? 'No phone'}</p></td><td className="px-4 py-3">{formatDateOnly(patient.dateOfBirth)}</td><td className="px-4 py-3">{patient.gender || 'Not set'}</td><td className="px-4 py-3">{patient._count?.appointments ?? 0}</td><td className="px-4 py-3">{patient._count?.visitNotes ?? 0}</td><td className="px-4 py-3">{patient._count?.invoices ?? 0}</td><td className="px-4 py-3">{patient._count?.files ?? 0}</td></tr>)}</tbody>
        </table>
      </div>}
    </Card>
  </div>;
}
