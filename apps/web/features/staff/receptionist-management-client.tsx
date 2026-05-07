'use client';

import { useEffect, useMemo, useState } from 'react';
import { Headset, Search, ShieldCheck, UserPlus } from 'lucide-react';
import { EmptyState } from '@/components/common/empty-state';
import { ErrorState } from '@/components/common/error-state';
import { LoadingSkeleton } from '@/components/common/loading-skeleton';
import { SearchInput } from '@/components/common/search-input';
import { StatCard } from '@/components/common/stat-card';
import { RoleBadge } from '@/components/common/role-badge';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import type { Clinic, ClinicMember } from '@/features/clinics/types';
import { api } from '@/lib/api-client';

type ReceptionistForm = { name: string; email: string; phone: string };
const blankForm: ReceptionistForm = { name: '', email: '', phone: '' };

export function ReceptionistManagementClient() {
  const [clinics, setClinics] = useState<Clinic[]>([]);
  const [clinicId, setClinicId] = useState('');
  const [members, setMembers] = useState<ClinicMember[]>([]);
  const [form, setForm] = useState<ReceptionistForm>(blankForm);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return members;
    return members.filter((member) => [member.user.name, member.user.email, member.user.phone ?? ''].some((value) => value.toLowerCase().includes(needle)));
  }, [members, query]);

  async function load(nextClinicId = clinicId) {
    setLoading(true);
    setError('');
    try {
      const clinicRows = await api<Clinic[]>('/clinics');
      setClinics(clinicRows);
      const activeClinicId = nextClinicId || clinicRows[0]?.id || '';
      setClinicId(activeClinicId);
      if (!activeClinicId) {
        setMembers([]);
        return;
      }
      setMembers(await api<ClinicMember[]>(`/clinics/${activeClinicId}/receptionists`));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load receptionists');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  async function changeClinic(id: string) {
    setClinicId(id);
    await load(id);
  }

  async function createReceptionist(event: React.FormEvent) {
    event.preventDefault();
    if (!clinicId) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await api<ClinicMember>(`/clinics/${clinicId}/receptionists`, {
        method: 'POST',
        body: JSON.stringify({ name: form.name, email: form.email, phone: form.phone || undefined })
      });
      setForm(blankForm);
      setNotice('Receptionist account saved. Share onboarding credentials through your clinic process.');
      await load(clinicId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save receptionist');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <LoadingSkeleton />;
  if (error && !clinicId) return <ErrorState message={error} />;
  if (!clinicId) return <EmptyState title="No clinic access" description="Join or create a clinic before managing receptionists." />;

  return <div className="space-y-6">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div><h2 className="text-3xl font-bold tracking-tight text-ink">Receptionists</h2><p className="mt-1 text-sm text-muted">Create and review front-desk users for appointment, queue, patient, and billing workflows.</p></div>
      {clinics.length > 1 ? <select className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm" value={clinicId} onChange={(event) => void changeClinic(event.target.value)}>{clinics.map((clinic) => <option key={clinic.id} value={clinic.id}>{clinic.name}</option>)}</select> : null}
    </div>

    <div className="grid gap-4 md:grid-cols-3">
      <StatCard label="Receptionists" value={members.length} icon={Headset} helper="Front-desk accounts" />
      <StatCard label="Active users" value={members.filter((member) => member.user.isActive).length} icon={ShieldCheck} helper="Can access clinic" />
      <StatCard label="Search results" value={filtered.length} icon={Search} helper="Current filter" />
    </div>

    <Card>
      <CardHeader title="Create receptionist" description="Creates or reuses a user and assigns the receptionist role for this clinic." action={<UserPlus className="h-5 w-5 text-cyan-600" />} />
      <form onSubmit={createReceptionist} className="grid gap-4 md:grid-cols-[1fr_1fr_1fr_auto] md:items-end">
        <label className="text-sm font-medium text-slate-700">Name<input className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} minLength={2} required /></label>
        <label className="text-sm font-medium text-slate-700">Email<input className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required /></label>
        <label className="text-sm font-medium text-slate-700">Phone<input className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} /></label>
        <Button disabled={saving}>{saving ? 'Saving...' : 'Save'}</Button>
      </form>
      {error ? <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p> : null}
      {notice ? <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</p> : null}
    </Card>

    <Card>
      <CardHeader title="Reception desk team" description="Clinic-scoped staff list used by reception workflows." action={<SearchInput value={query} onChange={setQuery} placeholder="Search receptionists" />} />
      {filtered.length === 0 ? <EmptyState title="No receptionists found" description="Create a receptionist or clear the current search." /> : <div className="overflow-x-auto rounded-2xl border border-slate-200">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">User</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Added</th></tr></thead>
          <tbody className="divide-y divide-slate-100 bg-white">{filtered.map((member) => <tr key={member.id}><td className="px-4 py-3"><p className="font-medium text-ink">{member.user.name}</p><p className="text-xs text-muted">{member.user.email}</p><p className="text-xs text-muted">{member.user.phone ?? 'No phone'}</p></td><td className="px-4 py-3"><RoleBadge role={member.role} /></td><td className="px-4 py-3">{member.user.isActive ? 'Active' : 'Inactive'}</td><td className="px-4 py-3">{new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' }).format(new Date(member.createdAt))}</td></tr>)}</tbody>
        </table>
      </div>}
    </Card>
  </div>;
}
